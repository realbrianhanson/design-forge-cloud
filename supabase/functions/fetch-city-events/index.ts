import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { parseEvents, SOURCE_URL } from './parse.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Internal pipeline auth: when PIPELINE_SECRET is set, require it for all
  // non-OPTIONS requests. This blocks anonymous abuse of AI/credit-burning
  // endpoints. Cron jobs and admin triggers must send the header:
  //   x-pipeline-secret: <PIPELINE_SECRET>
  const __pipelineSecret = Deno.env.get('PIPELINE_SECRET');
  if (__pipelineSecret) {
    const __provided = req.headers.get('x-pipeline-secret');
    if (__provided !== __pipelineSecret) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
  }


  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    let options: { dryRun?: boolean } = {};
    try {
      if (req.method === 'POST') options = await req.json();
    } catch { /* ignore */ }
    const dryRun = options.dryRun ?? false;

    console.log(`Fetching ${SOURCE_URL} (dryRun: ${dryRun})...`);

    const response = await fetch(SOURCE_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch source: ${response.status}`);
    }

    const html = await response.text();
    console.log(`Fetched HTML: ${html.length} bytes`);

    const events = parseEvents(html);
    if (!events.length) throw new Error('No city event cards found. Check the source markup.');
    console.log(`Parsed ${events.length} unique events`);

    let created = 0;
    let updated = 0;
    let skipped = 0;

    if (!dryRun) {
      for (const event of events) {
        if (!event.startTime || Date.parse(event.startTime) < Date.now()) {
          console.log(`Skipping past or undated event: ${event.title}`);
          skipped++;
          continue;
        }

        const { data: existing, error: lookupError } = await supabase
          .from('events')
          .select('id')
          .eq('source_type', 'imported')
          .eq('external_id', event.externalId)
          .maybeSingle();

        if (lookupError) throw lookupError;

        const eventData = {
          title: event.title,
          category: event.category,
          start_time: event.startTime,
          location_name: event.location,
          price_type: event.price,
          source_type: 'imported',
          external_id: event.externalId,
          ticket_url: event.url,
          image_url: event.imageUrl,
          organizer_name: 'events.jacksonville.gov',
        };

        if (existing) {
          const { error } = await supabase
            .from('events')
            .update(eventData)
            .eq('id', existing.id);
          if (error) { console.error('Update error:', error); skipped++; } else { updated++; }
        } else {
          const slug = event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 85).replace(/-$/, '');
          const { error } = await supabase.from('events').insert({
            ...eventData,
            slug: slug + '-' + event.startTime.slice(0, 10),
            status: 'approved',
          });
          if (error) { console.error('Insert error:', error); skipped++; } else { created++; }
        }
      }

      await supabase.from('city_event_imports').insert({
        events_fetched: events.length,
        events_created: created,
        events_updated: updated,
        events_skipped: skipped,
        success: true,
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        source: SOURCE_URL,
        dryRun,
        stats: {
          eventsFound: events.length,
          eventsCreated: created,
          eventsUpdated: updated,
          eventsSkipped: skipped,
        },
        sampleEvents: events.slice(0, 10).map(e => ({
          title: e.title,
          dateText: e.dateText,
          timeText: e.timeText,
          startTime: e.startTime,
          url: e.url,
        })),
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('fetch-city-events error:', error);
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
