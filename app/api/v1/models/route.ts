import { MODEL } from '@/lib/relay'

/** Some apps ask for a list before they let you pick. There is one model. */
export function GET() {
  return Response.json({
    object: 'list',
    data: [{ id: MODEL, type: 'model', object: 'model', display_name: 'Claude through Zlaude', owned_by: 'anthropic', created: 0, created_at: '1970-01-01T00:00:00Z' }],
    has_more: false,
    first_id: MODEL,
    last_id: MODEL,
  })
}
