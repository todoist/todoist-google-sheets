import type { Task as RestTask } from '@todoist/sdk'

/**
 * Custom delimiter rather than using a comma as task content/descriptions
 * could contain commas. Chosen something that is almost certainly never
 * going to appear in a task content/description.
 */
export const DELIMITER = '...---...'

export const ExportOptionsNames = [
    'completed',
    'due',
    'priority',
    'description',
    'parentTask',
    'section',
    'assignee',
    'createdDate',
    'labels',
] as const

export const NonOptionalExportOptionsNames = [
    'taskId',
    'taskName',
    'sectionId',
    'parentTaskId',
] as const

export type ExportOptions = (typeof ExportOptionsNames)[number]

export type ExportOptionsToUse = Record<ExportOptions, boolean> & {
    includeCompleted: boolean
}

/**
 * The task fields the export reads. Both the SDK's tasks and the completed tasks mapped from the
 * Sync API response satisfy it.
 */
export type Task = Pick<
    RestTask,
    | 'id'
    | 'content'
    | 'description'
    | 'sectionId'
    | 'parentId'
    | 'checked'
    | 'priority'
    | 'labels'
    | 'due'
    | 'responsibleUid'
    | 'addedAt'
    | 'completedAt'
>
