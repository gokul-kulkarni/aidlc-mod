// The top card: the current stage and the one thing to do about it.
import { Badge, Button, Card, RelativeTime, Row, Stack, Text } from 'orca'
import { title, type Workflow } from './core.ts'
import { label, openQuestions, toReview, type Artifact } from './review.ts'

const FILE_LIMIT = 3

type Props = { workflow: Workflow; artifacts: Artifact[]; onOpen: (path: string) => void }

export function NowCard({ workflow, artifacts, onOpen }: Props) {
  if (workflow.status === 'Completed') return <Card title="Workflow complete" />
  const { waiting } = workflow
  const stage = waiting?.stage || workflow.currentStage
  const files = toReview(artifacts, stage)
  const open = openQuestions(artifacts, stage)
  const [first, ...rest] = files
  return (
    <Card title={title(stage)}>
      <Stack gap="sm">
        <Row gap="xs" align="center" wrap>
          <Badge tone={waiting ? 'warning' : 'accent'}>{waiting ? 'Your turn' : 'In progress'}</Badge>
          <Text muted size="xs">{title(workflow.agent)}</Text>
          <RelativeTime at={Date.parse(workflow.updated) || 0} format="short" muted />
        </Row>
        {waiting && <Text>{waiting.text}</Text>}
        {first && (
          <Button variant={waiting ? 'solid' : 'outline'} tone="accent" icon="file-text" onPress={() => onOpen(first.path)}>
            {first.isQuestions && open > 0 ? 'Answer questions' : `Open ${label(first)}`}
          </Button>
        )}
        {rest.length > 0 && (
          <Row gap="xs" wrap>
            {rest.slice(0, FILE_LIMIT).map(a => (
              <Button size="sm" variant="outline" onPress={() => onOpen(a.path)}>
                {label(a)}
              </Button>
            ))}
          </Row>
        )}
      </Stack>
    </Card>
  )
}
