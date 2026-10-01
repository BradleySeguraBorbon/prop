-- =====================================================================
-- Búsqueda del catálogo: propiedades publicadas con filtros, para la lista
-- y el mapa de la app (pantalla search).
--
-- security invoker: corre con los permisos de quien busca, así RLS aplica
-- igual que en una consulta directa. Además se filtra status = 'publicada',
-- porque RLS también deja ver al dueño sus propiedades no publicadas y
-- esas no van en el catálogo.
-- =====================================================================

create function public.search_properties(
  -- Provincia, cantón o distrito (admin_divisions): incluye sus divisiones hijas
  p_division_id uuid default null,
  p_min_price numeric default null,
  p_max_price numeric default null,
  p_types public.property_type[] default null,
  p_min_capacity integer default null,
  -- Bordes visibles del mapa, en grados; sin ellos no se filtra por zona del mapa
  p_north numeric default null,
  p_south numeric default null,
  p_east numeric default null,
  p_west numeric default null,
  p_limit integer default 50,
  p_offset integer default 0
)
returns table (
  id uuid,
  title text,
  type public.property_type,
  capacity integer,
  monthly_price numeric,
  photo_url text,
  latitude numeric,
  longitude numeric,
  locality text,
  canton text,
  is_featured boolean,
  -- Total de coincidencias sin el límite, para el contador de resultados
  total_count bigint
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    p.id,
    p.title,
    p.type,
    p.capacity,
    p.monthly_price,
    (
      select ph.url from property_photos ph
      where ph.property_id = p.id
      order by ph.sort_order
      limit 1
    ) as photo_url,
    l.latitude,
    l.longitude,
    l.locality,
    l.admin_area_2 as canton,
    -- Destacado vigente: activo y sin vencer
    (p.is_featured and (p.featured_until is null or p.featured_until > now())) as is_featured,
    count(*) over () as total_count
  from properties p
  join locations l on l.id = p.location_id
  -- La ubicación guarda la división más específica; sus ancestros permiten filtrar por cualquier nivel
  left join admin_divisions d on d.id = l.admin_division_id
  left join admin_divisions d_parent on d_parent.id = d.parent_id
  left join admin_divisions d_grandparent on d_grandparent.id = d_parent.parent_id
  where p.status = 'publicada'
    and (p_division_id is null or p_division_id in (d.id, d_parent.id, d_grandparent.id))
    and (p_min_price is null or p.monthly_price >= p_min_price)
    and (p_max_price is null or p.monthly_price <= p_max_price)
    and (p_types is null or p.type = any (p_types))
    and (p_min_capacity is null or p.capacity >= p_min_capacity)
    -- Con bordes, solo las que tienen coordenadas y caen dentro
    and (
      p_north is null or p_south is null or p_east is null or p_west is null
      or (
        l.latitude between p_south and p_north
        and l.longitude between p_west and p_east
      )
    )
  order by
    (p.is_featured and (p.featured_until is null or p.featured_until > now())) desc,
    p.published_at desc nulls last,
    p.id
  limit least(greatest(coalesce(p_limit, 50), 1), 200)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

-- Catálogo público: también la usa quien navega sin sesión
revoke execute on function public.search_properties from public, anon;
grant execute on function public.search_properties to authenticated, anon;

-- Búsqueda por los bordes del mapa
create index locations_coordinates_idx on public.locations (latitude, longitude);
