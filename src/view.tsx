import { atom, Progress, read, set, Stack, Tab, Tabs, Text } from 'orca'
import { title, type Workflow } from './core.ts'
import { NowCard } from './now.tsx'
import { isListed, type Artifact } from './review.ts'
import { Activity, Files, Stages } from './tabs.tsx'

const tab = atom('tab', 'stages', { persist: 'plugin' })

type Props = { workflow: Workflow; artifacts: Artifact[]; onOpen: (path: string) => void }

export function WorkflowView({ workflow, artifacts, onOpen }: Props) {
  const { done, total } = workflow
  return (
    <Stack gap="md">
      <Stack gap="xs">
        <Text weight="semibold">{workflow.project}</Text>
        <Text muted size="xs">
          {title(workflow.phase)} · {title(workflow.scope)} scope
        </Text>
        <Progress label={`${done} of ${total} stages done`} value={total > 0 ? (done / total) * 100 : 0} />
      </Stack>
      <NowCard workflow={workflow} artifacts={artifacts} onOpen={onOpen} />
      <Tabs label="Workflow details" value={read(tab)} onChange={value => set(tab, value)}>
        <Tab value="stages" label="Stages">
          <Stages workflow={workflow} />
        </Tab>
        <Tab value="files" label={`Files ${artifacts.filter(isListed).length}`}>
          <Files artifacts={artifacts} stage={workflow.currentStage} onOpen={onOpen} />
        </Tab>
        <Tab value="activity" label="Activity">
          <Activity workflow={workflow} />
        </Tab>
      </Tabs>
    </Stack>
  )
}
