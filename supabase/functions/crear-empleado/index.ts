// @ts-nocheck
import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'No autorizado' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: authUser, error: authErr } = await userClient.auth.getUser();
    if (authErr || !authUser.user) {
      return new Response(JSON.stringify({ error: 'Sesión inválida' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: solicitantePerfil } = await adminClient
      .from('perfiles')
      .select('id, rol, empresa_id, es_superadmin')
      .eq('id', authUser.user.id)
      .single();

    const body = await req.json();
    const empresaIdDestino = solicitantePerfil?.es_superadmin
      ? (body.empresa_id || solicitantePerfil?.empresa_id)
      : solicitantePerfil?.empresa_id;

    if (!empresaIdDestino) {
      return new Response(JSON.stringify({ error: 'Empresa no encontrada' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!solicitantePerfil?.es_superadmin && solicitantePerfil?.rol !== 'admin') {
      return new Response(JSON.stringify({ error: 'Solo administradores pueden agregar personal' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
      email: body.email,
      password: body.password,
      email_confirm: true,
    });

    if (createErr || !created.user) {
      return new Response(JSON.stringify({ error: createErr?.message || 'Error creando usuario' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { error: perfilErr } = await adminClient.from('perfiles').upsert(
      {
        id: created.user.id,
        email: body.email,
        nombre: body.nombre,
        apellido: body.apellido || null,
        telefono: body.telefono || null,
        telefono_whatsapp: body.telefono || null,
        rol: body.rol || 'vendedor',
        empresa_id: empresaIdDestino,
        sucursal_id: body.sucursal_id || null,
        activo: true,
      },
      { onConflict: 'id' }
    );

    if (perfilErr) {
      return new Response(JSON.stringify({ error: perfilErr.message }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ ok: true, user_id: created.user.id }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err?.message || 'Error interno' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});