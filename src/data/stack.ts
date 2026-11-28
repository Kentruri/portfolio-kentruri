import {
  siReact, siNextdotjs, siRemix, siVuedotjs, siRedux, siTypescript, siJavascript, siPhp, siPython,
  siLaravel, siDjango, siNodedotjs, siPostgresql, siMysql, siDocker, siGit, siNginx, siNetlify,
  siGithubactions, siLangchain, siClaude, siStyledcomponents, siTestinglibrary, siLerna,
} from 'simple-icons'

export type Magnet = { id: string; label: string; path?: string }

const icon = (s: { slug: string; title: string; path: string }): Magnet => ({ id: s.slug, label: s.title, path: s.path })

export const MAGNETS: Magnet[] = [
  icon(siReact), icon(siNextdotjs), icon(siRemix), icon(siVuedotjs), icon(siRedux), icon(siTypescript),
  icon(siJavascript), icon(siPhp), icon(siPython), icon(siLaravel), icon(siDjango), icon(siNodedotjs),
  icon(siPostgresql), icon(siMysql), icon(siDocker), icon(siGit), icon(siNginx), icon(siNetlify),
  icon(siGithubactions), icon(siLangchain), icon(siClaude), icon(siStyledcomponents), icon(siTestinglibrary), icon(siLerna),
  { id: 'aws', label: 'AWS' }, { id: 'lambda', label: 'Lambda' }, { id: 'dynamodb', label: 'DynamoDB' },
  { id: 'sqs', label: 'SQS' }, { id: 'sns', label: 'SNS' }, { id: 's3', label: 'S3' }, { id: 'azure', label: 'Azure' },
  { id: 'rag', label: 'RAG' }, { id: 'mcp', label: 'MCP' }, { id: 'pinecone', label: 'Pinecone' },
]
