-- Enable pg_trgm extension for fuzzy/typo-tolerant text search
create extension if not exists pg_trgm;

-- GIN trigram indexes for fast similarity queries on Mongolian recipe names/descriptions
create index if not exists recipes_name_mn_trgm_idx
  on recipes using gin (name_mn gin_trgm_ops);

create index if not exists recipes_description_mn_trgm_idx
  on recipes using gin (description_mn gin_trgm_ops);

-- RPC: fuzzy search recipes by trigram similarity
-- name_mn weighted 2x over description_mn (more important for relevance)
-- Returns published recipes above threshold, ordered by combined similarity score
create or replace function search_recipes_by_trigram(
  query_text        text,
  similarity_threshold float default 0.25,
  result_limit      int   default 120
)
returns table (
  id              uuid,
  trgm_similarity float
)
language sql
stable
as $$
  select
    r.id,
    -- Weighted: name_mn counts double vs description_mn
    (
      coalesce(similarity(r.name_mn, query_text), 0) * 2
      + coalesce(similarity(r.description_mn, query_text), 0)
    ) / 3.0 as trgm_similarity
  from recipes r
  where
    r.is_published = true
    and (
      similarity(r.name_mn, query_text) >= similarity_threshold
      or similarity(r.description_mn, query_text) >= similarity_threshold
    )
  order by trgm_similarity desc
  limit result_limit;
$$;
