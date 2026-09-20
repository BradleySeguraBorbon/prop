-- Va en su propia migración: un valor nuevo de enum no puede usarse
-- en la misma transacción en la que se agrega.
alter type public.user_role add value 'gestor';