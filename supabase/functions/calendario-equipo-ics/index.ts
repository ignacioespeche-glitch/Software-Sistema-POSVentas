// @ts-nocheck
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const MAPA_PERSONAS: Record<string, { email: string; nombre: string }> = {
  igna: { email: 'igna03espeche@gmail.com', nombre: 'Igna - GEMI' },
  giuli: { email: 'giuliimicarelli1@gmail.com', nombre: 'Giuli - GEMI' },
  juan: { email: 'gimenezjuan2468@gmail.com', nombre: 'Juan - GEMI' },
};

function escaparTextoICS(texto: string): string {
  return (texto || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function formatearFechaHoraICS(fechaISO: string, hhmm: string): string {
  const [anio, mes, dia] = fechaISO.split('-');
  const [hh, mm] = hhmm.split(':');
  return `${anio}${mes}${dia}T${hh.padStart(2, '0')}${mm.padStart(2, '0')}00`;
}

function sumarUnDia(fechaISO: string): string {
  const d = new Date(`${fechaISO}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().split('T')[0].replace(/-/g, '');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      },
    });
  }

  try {
    const url = new URL(req.url);
    const personaParam = (url.searchParams.get('persona') || 'todos').toLowerCase().trim();
    const tokenParam = url.searchParams.get('token') || '';

    const secretEsperado = Deno.env.get('CALENDARIO_EQUIPO_TOKEN') || 'gemi2026equipo';
    if (tokenParam !== secretEsperado) {
      return new Response('No autorizado', { status: 401 });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    let query = supabase
      .from('saas_calendario_equipo')
      .select('*')
      .order('fecha', { ascending: true });

    const personaInfo = MAPA_PERSONAS[personaParam];
    const esIndividual = Boolean(personaInfo);

    if (personaInfo) {
      query = query.eq('responsable_email', personaInfo.email);
    }

    const { data: eventos, error } = await query;
    if (error) throw error;

    const nombreCalendario = personaInfo ? personaInfo.nombre : 'GEMI · Equipo Completo';

    const lineas: string[] = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//GEMI Software//Agenda Equipo//ES',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      `X-WR-CALNAME:${escaparTextoICS(nombreCalendario)}`,
      'X-WR-TIMEZONE:America/Argentina/Mendoza',
      'REFRESH-INTERVAL;VALUE=DURATION:PT15M',
      'X-PUBLISHED-TTL:PT15M',
    ];

    for (const ev of eventos || []) {
      const uid = `${ev.id}@gemisoftware.com`;
      const tituloFinal = esIndividual
        ? ev.titulo
        : `[${ev.responsable_nombre}] ${ev.titulo}`;

      const descripcionPartes = [
        ev.notas || '',
        ev.local_o_cliente ? `Local/Cliente: ${ev.local_o_cliente}` : '',
        `Responsable: ${ev.responsable_nombre}`,
      ].filter(Boolean);

      lineas.push('BEGIN:VEVENT');
      lineas.push(`UID:${uid}`);
      lineas.push(`DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`);
      lineas.push(`SUMMARY:${escaparTextoICS(tituloFinal)}`);

      if (descripcionPartes.length > 0) {
        lineas.push(`DESCRIPTION:${escaparTextoICS(descripcionPartes.join('\n'))}`);
      }
      if (ev.local_o_cliente) {
        lineas.push(`LOCATION:${escaparTextoICS(ev.local_o_cliente)}`);
      }

      const matchHora = (ev.hora || '').match(/(\d{1,2}:\d{2})\s*(?:a|-)\s*(\d{1,2}:\d{2})/i);

      if (matchHora) {
        const inicio = formatearFechaHoraICS(ev.fecha, matchHora[1]);
        const fin = formatearFechaHoraICS(ev.fecha, matchHora[2]);
        lineas.push(`DTSTART;TZID=America/Argentina/Mendoza:${inicio}`);
        lineas.push(`DTEND;TZID=America/Argentina/Mendoza:${fin}`);

        if (esIndividual) {
          lineas.push('BEGIN:VALARM');
          lineas.push('ACTION:DISPLAY');
          lineas.push(`DESCRIPTION:${escaparTextoICS(tituloFinal)}`);
          lineas.push('TRIGGER:-PT15M');
          lineas.push('END:VALARM');
        }
      } else {
        const fechaCompacta = ev.fecha.replace(/-/g, '');
        const fechaSiguiente = sumarUnDia(ev.fecha);
        lineas.push(`DTSTART;VALUE=DATE:${fechaCompacta}`);
        lineas.push(`DTEND;VALUE=DATE:${fechaSiguiente}`);

        if (esIndividual) {
          lineas.push('BEGIN:VALARM');
          lineas.push('ACTION:DISPLAY');
          lineas.push(`DESCRIPTION:${escaparTextoICS(tituloFinal)}`);
          lineas.push('TRIGGER;VALUE=DURATION:PT8H30M');
          lineas.push('END:VALARM');
        }
      }

      lineas.push('END:VEVENT');
    }

    lineas.push('END:VCALENDAR');

    return new Response(lineas.join('\r\n'), {
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `inline; filename="${personaParam}-gemi.ics"`,
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      },
    });
  } catch (err: any) {
    return new Response(`Error generando calendario: ${err.message}`, { status: 500 });
  }
});