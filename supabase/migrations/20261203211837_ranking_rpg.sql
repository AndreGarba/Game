-- Ranking do RPG por tempo: uma linha por jogador, sempre com a partida em que ele achou os 26
-- cartões Ultra Blue no MENOR tempo. Jogador = id anônimo do aparelho + nome (já normalizado pela
-- function, sem diferença de maiúsculas): num evento, várias pessoas jogam no mesmo aparelho, e só
-- o id juntaria todas numa linha. O tempo é `ticks` (60 por segundo),
-- contado pelo servidor ao refazer a partida com o motor a partir de semente + personagem + log;
-- nunca vem do cliente. Quem escreve é só a Edge Function registrar-partida (service_role). O
-- cliente lê só pela RPC ranking_top.

create table public.ranking (
  id uuid primary key default gen_random_uuid(),
  jogador_id uuid not null,
  nome text not null check (char_length(nome) between 1 and 16),
  ticks integer not null check (ticks > 0),
  -- Semente + personagem + log da melhor partida: dá para refazer e auditar qualquer linha.
  semente bigint not null check (semente between 0 and 4294967295),
  personagem text not null,
  versao_mundo text not null,
  log jsonb not null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create unique index ranking_jogador on public.ranking (jogador_id, lower(nome));
create index ranking_ordem on public.ranking (ticks asc, atualizado_em asc);

-- Partidas sendo refeitas. Refazer uma partida longa passa do teto de CPU de uma chamada da
-- function (2 s), então o servidor refaz em etapas e guarda aqui o mundo entre uma e outra. O
-- estado é texto, não jsonb: vai e volta exatamente como a function serializou.
create table public.replays_pendentes (
  id uuid primary key default gen_random_uuid(),
  jogador_id uuid not null,
  nome text not null check (char_length(nome) between 1 and 16),
  log jsonb not null,
  replay text not null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index replays_pendentes_criado_em on public.replays_pendentes (criado_em);

-- Rate limit por IP, em janelas de 1 minuto.
create table public.envios_por_ip (
  ip text not null,
  janela timestamptz not null,
  contagem integer not null default 0,
  primary key (ip, janela)
);

-- RLS ligada e nenhuma política: o cliente não lê nem escreve direto em nenhuma das três.
alter table public.ranking enable row level security;
alter table public.replays_pendentes enable row level security;
alter table public.envios_por_ip enable row level security;
revoke all on public.ranking from anon, authenticated;
revoke all on public.replays_pendentes from anon, authenticated;
revoke all on public.envios_por_ip from anon, authenticated;

-- Leitura pública do ranking, sem expor jogador_id (que é o que permite gravar no lugar de alguém).
-- Empate no tempo: quem chegou nele primeiro fica na frente.
create function public.ranking_top(limite integer default 10)
returns table (posicao integer, nome text, ticks integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (row_number() over (order by r.ticks asc, r.atualizado_em asc))::integer,
    r.nome,
    r.ticks
  from public.ranking r
  order by r.ticks asc, r.atualizado_em asc
  limit least(greatest(coalesce(limite, 10), 1), 50);
$$;

revoke all on function public.ranking_top(integer) from public;
grant execute on function public.ranking_top(integer) to anon, authenticated;

-- Grava a partida se ela for a mais rápida do jogador (aparelho + nome). Mudou só a caixa das
-- letras, é o mesmo jogador, e o nome passa a ser escrito como agora.
create function public.registrar_partida(
  p_jogador_id uuid,
  p_nome text,
  p_ticks integer,
  p_semente bigint,
  p_personagem text,
  p_versao_mundo text,
  p_log jsonb
)
returns table (melhor boolean, ticks integer, posicao integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_melhor boolean;
  v_atual public.ranking%rowtype;
begin
  select * into v_atual from public.ranking r
  where r.jogador_id = p_jogador_id and lower(r.nome) = lower(p_nome)
  for update;

  v_melhor := not found or p_ticks < v_atual.ticks;

  if v_melhor then
    insert into public.ranking as r (jogador_id, nome, ticks, semente, personagem, versao_mundo, log)
    values (p_jogador_id, p_nome, p_ticks, p_semente, p_personagem, p_versao_mundo, p_log)
    on conflict (jogador_id, lower(nome)) do update set
      nome = excluded.nome,
      ticks = excluded.ticks,
      semente = excluded.semente,
      personagem = excluded.personagem,
      versao_mundo = excluded.versao_mundo,
      log = excluded.log,
      atualizado_em = now();
  else
    update public.ranking r set nome = p_nome where r.id = v_atual.id;
  end if;

  select * into v_atual from public.ranking r
  where r.jogador_id = p_jogador_id and lower(r.nome) = lower(p_nome);

  return query
  select
    v_melhor,
    v_atual.ticks,
    (
      select count(*)::integer + 1
      from public.ranking o
      where o.ticks < v_atual.ticks
        or (o.ticks = v_atual.ticks and o.atualizado_em < v_atual.atualizado_em)
    );
end;
$$;

revoke all on function public.registrar_partida(uuid, text, integer, bigint, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.registrar_partida(uuid, text, integer, bigint, text, text, jsonb) to service_role;

-- Conta um envio do IP na janela do minuto atual. Devolve false quando passou do limite.
create function public.contar_envio_ip(p_ip text, p_max integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_contagem integer;
begin
  insert into public.envios_por_ip as e (ip, janela, contagem)
  values (p_ip, date_trunc('minute', now()), 1)
  on conflict (ip, janela) do update set contagem = e.contagem + 1
  returning e.contagem into v_contagem;

  -- Limpeza preguiçosa: janelas com mais de 1 hora não servem para mais nada.
  delete from public.envios_por_ip e where e.janela < now() - interval '1 hour';

  return v_contagem <= p_max;
end;
$$;

revoke all on function public.contar_envio_ip(text, integer) from public, anon, authenticated;
grant execute on function public.contar_envio_ip(text, integer) to service_role;
