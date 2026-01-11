// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs
import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') || '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
);

console.log("Hello from Functions!")

Deno.serve(async (req) => {
  try {
    // Consultar alquileres activos cuya fecha estimada de fin ya pasó
    const { data: alquileres, error: fetchError } = await supabase
      .from('alquileres')
      .select('id_alquiler')
      .eq('estado_alquiler', 'activo')
      .lt('fecha_hora_fin_estimada', new Date().toISOString());

    if (fetchError) {
      console.error('Error al obtener alquileres:', fetchError);
      return new Response(
        JSON.stringify({ error: 'Error al obtener alquileres expirados' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Actualizar el estado de los alquileres expirados a 'completado'
    const { error: updateError } = await supabase
      .from('alquileres')
      .update({ estado_alquiler: 'completado' })
      .in('id_alquiler', alquileres.map((a) => a.id_alquiler));

    if (updateError) {
      console.error('Error al actualizar alquileres:', updateError);
      return new Response(
        JSON.stringify({ error: 'Error al actualizar alquileres expirados' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ message: 'Alquileres expirados actualizados correctamente' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error inesperado:', error);
    return new Response(
      JSON.stringify({ error: 'Error inesperado al procesar la solicitud' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
})

async function actualizarAlquileresExistentes() {
  try {
    // Consultar alquileres activos cuya fecha estimada de fin ya pasó
    const { data: alquileres, error: fetchError } = await supabase
      .from('alquileres')
      .select('id_alquiler')
      .eq('estado_alquiler', 'activo')
      .lt('fecha_hora_fin_estimada', new Date().toISOString());

    if (fetchError) {
      console.error('Error al obtener alquileres existentes:', fetchError);
      return { error: 'Error al obtener alquileres existentes expirados' };
    }

    if (!alquileres || alquileres.length === 0) {
      console.log('No hay alquileres existentes para actualizar.');
      return { message: 'No hay alquileres existentes para actualizar.' };
    }

    // Actualizar el estado de los alquileres expirados a 'completado'
    const { error: updateError } = await supabase
      .from('alquileres')
      .update({ estado_alquiler: 'completado' })
      .in('id_alquiler', alquileres.map((a) => a.id_alquiler));

    if (updateError) {
      console.error('Error al actualizar alquileres existentes:', updateError);
      return { error: 'Error al actualizar alquileres existentes expirados' };
    }

    console.log('Alquileres existentes actualizados correctamente.');
    return { message: 'Alquileres existentes actualizados correctamente.' };
  } catch (error) {
    console.error('Error inesperado al actualizar alquileres existentes:', error);
    return { error: 'Error inesperado al procesar la solicitud' };
  }
}

// Llamar a la función adicional para actualizar alquileres existentes
actualizarAlquileresExistentes().then((resultado) => {
  if (resultado.error) {
    console.error(resultado.error);
  } else {
    console.log(resultado.message);
  }
});

/* To invoke locally:

  1. Run `supabase start` (see: https://supabase.com/docs/reference/cli/supabase-start)
  2. Make an HTTP request:

  curl -i --location --request POST 'http://127.0.0.1:54321/functions/v1/check-expired-rentals' \
    --header 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0' \
    --header 'Content-Type: application/json' \
    --data '{"name":"Functions"}'

*/
