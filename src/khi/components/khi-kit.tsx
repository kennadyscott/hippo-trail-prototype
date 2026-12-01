'use client'
/**
 * Hippo Basecamp: the last fourteen tools (Kennady, December 1, 2026: "I want to finish building all of our tools first"). This
 * file hands each scene to its drawing: the measurement tools are in khi-kit-measure.tsx and the shape tools in khi-kit-shapes.tsx.
 */
import {kitSees, type KitScene} from '@/lib/khi-kit'
import {Balance, Clock, Coins, Liquid, Ruler, UnitRows} from './khi-kit-measure'
import {FractionTowers, Geoboard, PatternBlocks, Protractor, Rods, Solids, Tangram, UnitCubes} from './khi-kit-shapes'

export const KIT_NAMES: Record<KitScene['tool'], string> = {RUL: 'Ruler', NS: 'Nonstandard measuring tools', BAL: 'Balance scale', LV: 'Liquid volume tool', CLK: 'Clock', CN: 'Coins and bills', GB: 'Geoboard', PB: 'Pattern blocks', TAN: 'Tangram', SOL: 'Geometric solids', UC: 'Unit cubes', PRO: 'Protractor', FT: 'Fraction towers', CR: 'Cuisenaire rods'}
/** Words for a tool: what a student can see on it, never the answer worked out. The full form adds the tool's name. */
export const describeKit = (scene: KitScene, full: boolean): string => (full ? `${KIT_NAMES[scene.tool]}. ${kitSees(scene)}` : kitSees(scene))

export function KitView({scene, onChange}: {scene: KitScene; onChange?: (s: KitScene) => void}) {
  switch (scene.tool) {
    case 'RUL': return <Ruler scene={scene} onChange={onChange} />
    case 'NS': return <UnitRows scene={scene} onChange={onChange} />
    case 'BAL': return <Balance scene={scene} onChange={onChange} />
    case 'LV': return <Liquid scene={scene} onChange={onChange} />
    case 'CLK': return <Clock scene={scene} onChange={onChange} />
    case 'CN': return <Coins scene={scene} onChange={onChange} />
    case 'GB': return <Geoboard scene={scene} onChange={onChange} />
    case 'PB': return <PatternBlocks scene={scene} onChange={onChange} />
    case 'TAN': return <Tangram scene={scene} onChange={onChange} />
    case 'SOL': return <Solids scene={scene} onChange={onChange} />
    case 'UC': return <UnitCubes scene={scene} onChange={onChange} />
    case 'PRO': return <Protractor scene={scene} onChange={onChange} />
    case 'FT': return <FractionTowers scene={scene} onChange={onChange} />
    case 'CR': return <Rods scene={scene} onChange={onChange} />
  }
}
