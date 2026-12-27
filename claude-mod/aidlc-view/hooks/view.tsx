import { title, type Mark, type Workflow } from './core'

const GLYPHS: Record<Mark, string> = { done: '✓', active: '▶', gate: '?', revising: '↻', pending: '·', skipped: '–' }
const COLORS: Record<Mark, string | undefined> = {
  done: 'success',
  active: 'claude',
  gate: 'warning',
  revising: 'warning',
  pending: undefined,
  skipped: undefined,
}
const BAR = 12

export const bar = (done: number, total: number): string => {
  const filled = total > 0 ? Math.round((done / total) * BAR) : 0
  return '█'.repeat(filled) + '░'.repeat(BAR - filled)
}

/** The pane's tree. Only the open phase lists its stages, so it fits a short pane. */
export function draw({ Box, Text }: any, w: Workflow) {
  return (
    <Box flexDirection="column">
      <Text bold>{w.project}</Text>
      <Text dimColor>
        {w.scope} · {w.done}/{w.total} stages · {title(w.agent)}
      </Text>
      {w.waiting && (
        <Text color="warning" bold>
          Waiting on you: {w.waiting.text}
        </Text>
      )}
      <Text> </Text>
      {w.phases
        .filter(p => p.total > 0)
        .map(p => (
          <Box flexDirection="column">
            <Text bold={p.name === w.phase}>
              {bar(p.done, p.total)} {title(p.name)} {p.done}/{p.total}
            </Text>
            {p.name === w.phase &&
              p.stages
                .filter(s => s.isExecuted)
                .map(s => (
                  <Text color={COLORS[s.mark]} dimColor={s.mark === 'pending'}>
                    {'  '}
                    {GLYPHS[s.mark]} {title(s.slug)}
                  </Text>
                ))}
          </Box>
        ))}
      <Text> </Text>
      <Text dimColor>
        Sensors: {w.sensors.passed} passed, {w.sensors.failed} failed
      </Text>
      {w.activity.slice(0, 5).map(a => (
        <Text dimColor wrap="truncate-end">
          {a.time.slice(11, 16)}Z {a.text}
        </Text>
      ))}
    </Box>
  )
}
