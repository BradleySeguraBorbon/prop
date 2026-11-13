-- Fotos por propiedad en orden: las usan la búsqueda (primera foto de cada
-- resultado), el detalle y los paneles. Sin índice, cada consulta recorre la tabla.
create index property_photos_property_idx on public.property_photos (property_id, sort_order);
