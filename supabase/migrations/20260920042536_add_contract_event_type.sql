-- Tipo propio para eventos automáticos del contrato.
-- 'evento' queda reservado para los eventos manuales ("Agregar evento de contrato").
-- Va en su propia migración: un valor nuevo de enum no puede usarse
-- en la misma transacción en la que se agrega.
alter type public.contract_event_type add value 'contrato';