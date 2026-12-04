export type ExperimentType = 'baseline' | 'pagination' | 'virtualization'
export type ExperimentState = 'idle' | 'loading' | 'success' | 'error'

export interface FetchTiming {
  url: string
  fetchStart: number
  bodyReady: number
  jsonParsingStart: number
  jsonParsed: number
}

export interface RunTiming extends FetchTiming {
  experimentStart: number
  domUpdateStart: number
  domReady: number
  renderOpportunity: number | null
}

export interface ResourceTimingDetails {
  startTime: number
  responseStart: number
  responseEnd: number
  duration: number
  transferSize: number
  encodedBodySize: number
  decodedBodySize: number
}

export interface LongTaskMetrics {
  longTaskCount: number | null
  totalLongTaskDuration: number | null
  longestTaskDuration: number | null
}

export interface ExperimentResult extends LongTaskMetrics {
  runId: string
  experiment: ExperimentType
  timestamp: number
  receivedRecords: number
  renderedRows: number
  networkDuration: number | null
  fetchAndReadDuration: number
  jsonParsingDuration: number
  domUpdateDuration: number
  timeToDomReady: number
  estimatedRenderOpportunity: number | null
  transferSize: number | null
  encodedBodySize: number | null
  decodedBodySize: number | null
  resource: ResourceTimingDetails | null
  timing: RunTiming
}
