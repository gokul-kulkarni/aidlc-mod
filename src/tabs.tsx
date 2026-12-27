// The detail behind the top card: stages, files and activity.
import { Box, Collapsible, List, ListItem, RelativeTime, Row, Stack, Text } from 'orca'
import { title, type Mark, type Workflow } from './core.ts'
import { groupLabel, isListed, label, type Artifact } from './review.ts'

const ICONS = { done: 'check', active: 'play', gate: 'warning', revising: 'refresh', pending: 'more', skipped: 'next' } as const
const NOTES: Partial<Record<Mark, string>> = {
  active: 'In progress',
  gate: 'Awaiting your approval',
  revising: 'Revising',
}

export function Stages({ workflow }: { workflow: Workflow }) {
  // Initialization is bootstrap, and a phase the scope skips has nothing to show.
  const phases = workflow.phases.filter(p => p.total > 0 && p.name !== 'initialization')
  return (
    <Stack gap="xs">
      {phases.map(p => (
        <Collapsible title={`${title(p.name)}  ${p.done}/${p.total}`} defaultOpen={p.name === workflow.phase}>
          <List>
            {p.stages
              .filter(s => s.isExecuted)
              .map(s => (
                <ListItem
                  title={title(s.slug)}
                  description={NOTES[s.mark]}
                  icon={ICONS[s.mark]}
                  current={s.slug === workflow.currentStage}
                />
              ))}
          </List>
        </Collapsible>
      ))}
    </Stack>
  )
}

const note = ({ questions }: Artifact): string | undefined => {
  if (!questions || questions.total === 0) return undefined
  return questions.open > 0 ? `${questions.open} to answer` : `${questions.total} answered`
}

export function Files({ artifacts, stage, onOpen }: { artifacts: Artifact[]; stage: string; onOpen: (path: string) => void }) {
  const listed = artifacts.filter(isListed)
  if (listed.length === 0) return <Text muted size="xs">No files yet.</Text>
  const groups = [...new Set(listed.map(a => groupLabel(a.group)))]
  return (
    <Stack gap="xs">
      {groups.map((group, index) => (
        <Collapsible title={group} defaultOpen={index === 0 || group === title(stage)}>
          <List>
            {listed
              .filter(a => groupLabel(a.group) === group)
              .toSorted((a, b) => Number(b.isQuestions) - Number(a.isQuestions))
              .map(a => (
                <ListItem
                  title={label(a)}
                  description={note(a)}
                  icon={a.isQuestions ? 'info' : 'file-text'}
                  onPress={() => onOpen(a.path)}
                />
              ))}
          </List>
        </Collapsible>
      ))}
    </Stack>
  )
}

export function Activity({ workflow }: { workflow: Workflow }) {
  return (
    <Stack gap="sm">
      <Text muted size="xs">
        Sensors: {workflow.sensors.passed} passed, {workflow.sensors.failed} failed
      </Text>
      {workflow.activity.map(a => (
        <Row justify="between" gap="sm">
          <Box grow shrink>
            <Text size="xs" truncate>{a.text}</Text>
          </Box>
          <Box shrink={false}>
            <RelativeTime at={Date.parse(a.time) || 0} format="short" muted />
          </Box>
        </Row>
      ))}
    </Stack>
  )
}
