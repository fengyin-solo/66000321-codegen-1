<template>
  <div class="bg-slate-800 rounded-lg p-4 border border-slate-700">
    <div class="flex items-center justify-between mb-3">
      <h3 class="text-sm font-bold text-cyan-400">分子收藏夹</h3>
      <button @click="favoriteCurrent"
        :disabled="!moleculeStore.currentMolecule"
        :class="['text-xs px-2.5 py-1 rounded-lg border transition-all',
          currentMoleculeFavorited
            ? 'border-amber-500 bg-amber-900/30 text-amber-300'
            : 'border-slate-600 bg-slate-900 text-slate-300 hover:border-cyan-500']">
        {{ currentMoleculeFavorited ? '★ 已收藏' : '+ 收藏当前分子' }}
      </button>
    </div>
    <div class="flex flex-wrap gap-2 mb-3">
      <button v-for="folder in favStore.folders" :key="folder.id"
        @click="favStore.selectFolder(folder.id)"
        :class="['text-xs px-2.5 py-1 rounded-full border transition-all flex items-center gap-1',
          favStore.selectedFolderId === folder.id
            ? 'border-cyan-500 bg-cyan-900/40 text-cyan-300'
            : 'border-slate-600 bg-slate-900 text-slate-400 hover:border-slate-400']">
        <span>{{ folder.name }}</span>
        <span class="opacity-70">({{ favStore.folderCount(folder.id) }})</span>
      </button>
      <button @click="toggleAddFolder"
        class="text-xs px-2.5 py-1 rounded-full border border-dashed border-slate-600 text-slate-400 hover:border-cyan-500 hover:text-cyan-400">
        + 主题
      </button>
    </div>

    <div v-if="showAddFolder" class="mb-3 flex gap-2">
      <input v-model.trim="newFolderName" @keyup.enter="submitFolder"
        placeholder="研究主题名称（如：抗肿瘤先导化合物）"
        class="flex-1 bg-slate-900 border border-slate-600 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-cyan-500" />
      <button @click="submitFolder" class="text-xs px-3 py-1.5 rounded-lg bg-cyan-600 text-white hover:bg-cyan-500">创建</button>
    </div>
    <div v-if="favStore.currentFolder" class="flex items-center justify-between mb-2">
      <input v-if="editingFolder" v-model.trim="editingName" @keyup.enter="saveRename" @blur="saveRename"
        class="flex-1 bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs mr-2 focus:outline-none focus:border-cyan-500" />
      <div v-else class="text-xs text-slate-500 flex-1 mr-2 truncate">
        {{ favStore.currentFolder.description || '点击「改名」可重命名当前主题' }}
      </div>
      <div class="flex gap-1">
        <button @click="startRename" class="text-xs text-slate-500 hover:text-cyan-400 px-1">改名</button>
        <button @click="removeFolder" class="text-xs text-slate-500 hover:text-red-400 px-1">删除</button>
      </div>
    </div>
    <div class="flex gap-1 mb-3 bg-slate-900 rounded-lg p-1">
      <button v-for="tab in tabs" :key="tab.mode" @click="favStore.setViewMode(tab.mode)"
        :class="['flex-1 text-xs py-1.5 rounded-md transition-all',
          favStore.viewMode === tab.mode ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200']">
        {{ tab.label }}
      </button>
    </div>
    <div v-if="favStore.viewMode === 'list'">
      <div v-if="favStore.folders.length === 0" class="text-xs text-slate-500 py-6 text-center">
        尚无研究主题，点击「+ 主题」创建分组后即可收藏候选分子
      </div>
      <div v-else-if="favStore.currentFolderFavorites.length === 0" class="text-xs text-slate-500 py-6 text-center">
        当前研究主题下暂无收藏分子
      </div>
      <div v-else class="space-y-1.5 max-h-80 overflow-y-auto">
        <div v-for="entry in favStore.currentFolderFavorites" :key="entry.id"
          :class="['p-2 rounded-lg border transition-all',
            favStore.selectedFavoriteId === entry.id
              ? 'border-cyan-500 bg-cyan-900/30'
              : 'border-slate-700 bg-slate-900 hover:border-slate-500']">
          <div class="flex items-center justify-between">
            <span class="text-sm font-bold text-slate-200">{{ moleculeNameOf(entry) }}</span>
            <span class="text-xs px-1.5 py-0.5 rounded bg-slate-700 text-slate-400">{{ moleculeCategoryOf(entry) }}</span>
          </div>
          <div class="text-xs text-slate-500 mt-1 font-mono">{{ moleculeFormulaOf(entry) }}</div>
          <div class="flex items-center gap-2 mt-2">
            <button @click="previewFavorite(entry)" class="text-xs px-2 py-0.5 rounded bg-slate-700 text-cyan-300 hover:bg-slate-600">查看</button>
            <button @click="loadToMain(entry)" class="text-xs px-2 py-0.5 rounded bg-slate-700 text-slate-300 hover:bg-slate-600">载入主视图</button>
            <button @click="favStore.removeFavorite(entry.id)" class="text-xs px-2 py-0.5 rounded bg-slate-700 text-red-300 hover:bg-red-900/40 ml-auto">移除</button>
          </div>
        </div>
      </div>
    </div>
    <div v-else-if="favStore.viewMode === '3d'">
      <div v-if="!selectedFavMolecule" class="text-xs text-slate-500 py-6 text-center">
        点击列表中的「查看」即可在此预览分子的三维结构
      </div>
      <div v-else>
        <div ref="threeContainer" class="w-full h-64 bg-slate-950 rounded-lg border border-slate-700 mb-2"></div>
        <button @click="loadSelectedToMain" class="w-full text-xs py-1.5 rounded-lg bg-cyan-600 text-white hover:bg-cyan-500">
          载入主视图查看
        </button>
        <div class="mt-2 text-xs text-slate-500 font-mono break-all">{{ selectedFavMolecule.smiles }}</div>
      </div>
    </div>
    <div v-else-if="favStore.viewMode === 'props'">
      <div v-if="!selectedFavMolecule" class="text-xs text-slate-500 py-6 text-center">
        点击列表中的「查看」即可查看分子的 ADMET 性质
      </div>
      <div v-else>
        <div class="flex items-center justify-between mb-2">
          <span class="text-sm font-bold text-cyan-400">{{ selectedFavMolecule.name }}</span>
          <button @click="loadSelectedToMain" class="text-xs px-2 py-0.5 rounded bg-slate-700 text-cyan-300 hover:bg-slate-600">载入主视图</button>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div class="bg-slate-900 rounded-lg p-2">
            <div class="text-xs text-slate-500">LogP</div>
            <div class="text-lg font-bold text-slate-200">{{ selectedFavAdmet.logP }}</div>
          </div>
          <div class="bg-slate-900 rounded-lg p-2">
            <div class="text-xs text-slate-500">LogS</div>
            <div class="text-lg font-bold text-slate-200">{{ selectedFavAdmet.logS }}</div>
          </div>
          <div class="bg-slate-900 rounded-lg p-2">
            <div class="text-xs text-slate-500">蛋白结合率(%)</div>
            <div class="text-lg font-bold text-slate-200">{{ selectedFavAdmet.proteinBinding }}</div>
          </div>
          <div class="bg-slate-900 rounded-lg p-2">
            <div class="text-xs text-slate-500">生物利用度(%)</div>
            <div class="text-lg font-bold text-slate-200">{{ selectedFavAdmet.bioavailability }}</div>
          </div>
        </div>
        <div class="mt-2 space-y-1 text-xs">
          <div class="flex justify-between"><span class="text-slate-500">毒性评估</span><span class="text-slate-300">{{ selectedFavAdmet.toxicity }}</span></div>
          <div class="flex justify-between"><span class="text-slate-500">代谢稳定性</span><span class="text-slate-300">{{ selectedFavAdmet.metabolicStability }}</span></div>
          <div class="flex justify-between">
            <span class="text-slate-500">类药性(五规则)</span>
            <span :class="selectedFavAdmet.ruleOfFive ? 'text-green-400' : 'text-red-400'">
              {{ selectedFavAdmet.ruleOfFive ? '符合' : '不符' }}（违反 {{ selectedFavAdmet.violations }} 项）
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onUnmounted, nextTick } from 'vue'
import * as THREE from 'three'
import { useMoleculeStore, computeADMET } from '../store/molecule'
import { useFavoritesStore } from '../store/favorites'
import type { MoleculeData, ADMETProps, FavoriteEntry, FavoriteViewMode } from '../types'

const moleculeStore = useMoleculeStore()
const favStore = useFavoritesStore()

const tabs: { mode: FavoriteViewMode; label: string }[] = [
  { mode: 'list', label: '列表' },
  { mode: '3d', label: '三维结构' },
  { mode: 'props', label: '性质' }
]

const showAddFolder = ref(false)
const newFolderName = ref('')
const editingFolder = ref(false)
const editingName = ref('')

function toggleAddFolder() {
  showAddFolder.value = !showAddFolder.value
  if (showAddFolder.value) newFolderName.value = ''
}

function submitFolder() {
  const name = newFolderName.value.trim()
  if (name) favStore.createFolder(name)
  newFolderName.value = ''
  showAddFolder.value = false
}

function startRename() {
  const f = favStore.currentFolder
  if (!f) return
  editingName.value = f.name
  editingFolder.value = true
}

function saveRename() {
  if (!editingFolder.value) return
  const f = favStore.currentFolder
  if (f) favStore.renameFolder(f.id, editingName.value)
  editingFolder.value = false
}

function removeFolder() {
  const f = favStore.currentFolder
  if (!f) return
  if (confirm('确定删除研究主题「' + f.name + '」？该主题下的所有收藏将被移除。')) {
    favStore.deleteFolder(f.id)
  }
}

function moleculeOf(entry: FavoriteEntry): MoleculeData | undefined {
  return moleculeStore.molecules.find(m => m.id === entry.moleculeId)
}

function moleculeNameOf(entry: FavoriteEntry): string {
  return moleculeOf(entry)?.name ?? '未知分子'
}

function moleculeCategoryOf(entry: FavoriteEntry): string {
  return moleculeOf(entry)?.category ?? '—'
}

function moleculeFormulaOf(entry: FavoriteEntry): string {
  return moleculeOf(entry)?.formula ?? ''
}

const selectedFavMolecule = computed(() => {
  const e = favStore.selectedFavorite
  return e ? moleculeOf(e) : undefined
})

const DEFAULT_ADMET: ADMETProps = {
  logP: 0, logS: 0, toxicity: '—', proteinBinding: 0,
  metabolicStability: '—', bioavailability: 0, ruleOfFive: false, violations: 0
}

const selectedFavAdmet = computed<ADMETProps>(() => {
  const m = selectedFavMolecule.value
  return m ? computeADMET({ mw: m.mw, logP: m.logP, formula: m.formula }) : DEFAULT_ADMET
})

const currentMoleculeFavorited = computed(() => {
  const m = moleculeStore.currentMolecule
  return m ? favStore.isFavorite(m.id) : false
})

function favoriteCurrent() {
  const m = moleculeStore.currentMolecule
  if (!m) return
  const folder = favStore.ensureDefaultFolder()
  if (favStore.isFavorite(m.id)) {
    const existing = favStore.favorites.find(f => f.moleculeId === m.id)
    if (existing) favStore.removeFavorite(existing.id)
  } else {
    favStore.addFavorite(m.id, folder.id)
  }
}

function previewFavorite(entry: FavoriteEntry) {
  favStore.selectFavorite(entry.id)
  favStore.setViewMode('3d')
}

function loadToMain(entry: FavoriteEntry) {
  const m = moleculeOf(entry)
  if (m) moleculeStore.selectMolecule(m)
}

function loadSelectedToMain() {
  const e = favStore.selectedFavorite
  if (!e) return
  const m = moleculeOf(e)
  if (m) moleculeStore.selectMolecule(m)
}

const threeContainer = ref<HTMLDivElement | null>(null)
let scene: THREE.Scene | null = null
let renderer: THREE.WebGLRenderer | null = null
let animationId: number | null = null
function initMini() {
  const container = threeContainer.value
  if (!container) return
  if (animationId) { cancelAnimationFrame(animationId); animationId = null }
  if (renderer) { renderer.dispose(); renderer.forceContextLoss(); renderer = null }
  scene = new THREE.Scene()
  scene.background = new THREE.Color(0x020617)
  const camera = new THREE.PerspectiveCamera(60, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 1000)
  camera.position.set(0, 0, 10)
  scene.add(new THREE.AmbientLight(0xffffff, 0.6))
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.8)
  dirLight.position.set(5, 5, 5)
  scene.add(dirLight)
  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setSize(container.clientWidth, Math.max(1, container.clientHeight))
  container.innerHTML = ''
  container.appendChild(renderer.domElement)
  const group = new THREE.Group()
  scene.add(group)
  let dragging = false
  let px = 0
  let py = 0
  container.addEventListener('mousedown', (e) => { dragging = true; px = e.clientX; py = e.clientY })
  container.addEventListener('mouseup', () => { dragging = false })
  container.addEventListener('mouseleave', () => { dragging = false })
  container.addEventListener('mousemove', (e) => {
    if (!dragging) return
    group.rotation.y += (e.clientX - px) * 0.01
    group.rotation.x += (e.clientY - py) * 0.01
    px = e.clientX
    py = e.clientY
  })
  container.addEventListener('wheel', (e) => {
    e.preventDefault()
    camera.position.z = Math.max(3, Math.min(30, camera.position.z + e.deltaY * 0.01))
  }, { passive: false })
  function animate() {
    animationId = requestAnimationFrame(animate)
    renderer!.render(scene!, camera)
  }
  animate()
}
function renderMini() {
  const mol = selectedFavMolecule.value
  if (!scene || !mol) return
  const group = scene.children.find(c => c.type === 'Group')
  if (!group) return
  while (group.children.length > 0) group.remove(group.children[0])
  const center = { x: 0, y: 0, z: 0 }
  mol.atoms.forEach(a => { center.x += a.x; center.y += a.y; center.z += a.z })
  const n = mol.atoms.length || 1
  center.x /= n; center.y /= n; center.z /= n
  mol.atoms.forEach(atom => {
    const r = Math.max(0.15, atom.radius * 1.2)
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 32), new THREE.MeshPhongMaterial({ color: atom.color }))
    mesh.position.set(atom.x - center.x, atom.y - center.y, atom.z - center.z)
    group.add(mesh)
  })
  mol.bonds.forEach(bond => {
    const a1 = mol.atoms[bond.atom1]
    const a2 = mol.atoms[bond.atom2]
    if (!a1 || !a2) return
    const start = new THREE.Vector3(a1.x - center.x, a1.y - center.y, a1.z - center.z)
    const end = new THREE.Vector3(a2.x - center.x, a2.y - center.y, a2.z - center.z)
    const dirv = end.clone().sub(start)
    const len = dirv.length()
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, len, 16), new THREE.MeshPhongMaterial({ color: 0x64748b }))
    mesh.position.copy(start).add(dirv.multiplyScalar(0.5))
    mesh.lookAt(end)
    mesh.rotateX(Math.PI / 2)
    group.add(mesh)
  })
}
watch(() => favStore.viewMode, (mode) => {
  if (mode === '3d' && selectedFavMolecule.value) {
    nextTick(() => { if (!scene) initMini(); renderMini() })
  }
})
watch(() => favStore.selectedFavoriteId, () => {
  if (favStore.viewMode === '3d' && selectedFavMolecule.value) {
    nextTick(() => renderMini())
  }
})
onUnmounted(() => {
  if (animationId) cancelAnimationFrame(animationId)
})
</script>
