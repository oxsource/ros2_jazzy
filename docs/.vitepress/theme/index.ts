import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import './custom.css'

import HomeLanding from './components/HomeLanding.vue'
import ArchStack from './components/ArchStack.vue'
import CommCompare from './components/CommCompare.vue'
import ExecPipeline from './components/ExecPipeline.vue'
import BuildFlow from './components/BuildFlow.vue'
import LifecycleStates from './components/LifecycleStates.vue'
import KnowledgeGraph from './components/KnowledgeGraph.vue'
import ConceptIndex from './components/ConceptIndex.vue'
import GlossaryTable from './components/GlossaryTable.vue'
import OfficialIndex from './components/OfficialIndex.vue'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('HomeLanding', HomeLanding)
    app.component('ArchStack', ArchStack)
    app.component('CommCompare', CommCompare)
    app.component('ExecPipeline', ExecPipeline)
    app.component('BuildFlow', BuildFlow)
    app.component('LifecycleStates', LifecycleStates)
    app.component('KnowledgeGraph', KnowledgeGraph)
    app.component('ConceptIndex', ConceptIndex)
    app.component('GlossaryTable', GlossaryTable)
    app.component('OfficialIndex', OfficialIndex)
  }
} satisfies Theme
