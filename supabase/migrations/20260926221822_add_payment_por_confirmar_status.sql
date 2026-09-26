-- Estado intermedio del aviso de pago del inquilino, pendiente de confirmación del propietario.
-- Va en su propia migración: un valor nuevo de enum no puede usarse
-- en la misma transacción en la que se agrega.
alter type public.payment_record_status add value 'por_confirmar';
