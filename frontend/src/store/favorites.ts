import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { ResearchFolder, FavoriteEntry, FavoriteViewMode } from '../types'

const STORAGE_KEY = 'molecule-favorites-v1'

interface PersistShape {
  folders: ResearchFolder[]
  favorites: FavoriteEntry[]
}

function loadPersisted(): PersistShape {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as PersistShape
      if (Array.isArray(parsed.folders) && Array.isArray(parsed.favorites)) return parsed
    }
  } catch {
    /* ignore corrupt storage */
  }
  return { folders: [], favorites: [] }
}

function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

export const useFavoritesStore = defineStore('favorites', () => {
  const initial = loadPersisted()
  const folders = ref<ResearchFolder[]>(initial.folders)
  const favorites = ref<FavoriteEntry[]>(initial.favorites)
  const selectedFolderId = ref<string | null>(initial.folders[0]?.id ?? null)
  const selectedFavoriteId = ref<string | null>(null)
  const viewMode = ref<FavoriteViewMode>('list')

  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      folders: folders.value,
      favorites: favorites.value
    }))
  }

  const currentFolder = computed(() =>
    folders.value.find(f => f.id === selectedFolderId.value) ?? null
  )

  const currentFolderFavorites = computed(() => {
    if (!selectedFolderId.value) return [] as FavoriteEntry[]
    return favorites.value
      .filter(f => f.folderId === selectedFolderId.value)
      .sort((a, b) => b.addedAt - a.addedAt)
  })

  const selectedFavorite = computed(() =>
    favorites.value.find(f => f.id === selectedFavoriteId.value) ?? null
  )

  function folderCount(folderId: string): number {
    return favorites.value.filter(f => f.folderId === folderId).length
  }

  function createFolder(name: string, description = ''): ResearchFolder {
    const folder: ResearchFolder = {
      id: uid(),
      name: name.trim() || '新研究主题',
      description: description.trim(),
      createdAt: Date.now()
    }
    folders.value.push(folder)
    selectedFolderId.value = folder.id
    persist()
    return folder
  }

  function renameFolder(id: string, name: string) {
    const folder = folders.value.find(f => f.id === id)
    if (!folder) return
    folder.name = name.trim() || folder.name
    persist()
  }

  function deleteFolder(id: string) {
    folders.value = folders.value.filter(f => f.id !== id)
    favorites.value = favorites.value.filter(f => f.folderId !== id)
    if (selectedFolderId.value === id) {
      selectedFolderId.value = folders.value[0]?.id ?? null
    }
    persist()
  }

  function selectFolder(id: string) {
    selectedFolderId.value = id
  }

  function ensureDefaultFolder(): ResearchFolder {
    if (folders.value.length === 0) {
      return createFolder('默认研究主题', '未分类的候选分子')
    }
    if (!selectedFolderId.value || !folders.value.some(f => f.id === selectedFolderId.value)) {
      selectedFolderId.value = folders.value[0].id
    }
    return folders.value.find(f => f.id === selectedFolderId.value)!
  }

  function isFavorite(moleculeId: number, folderId?: string): boolean {
    return favorites.value.some(f =>
      f.moleculeId === moleculeId && (!folderId || f.folderId === folderId)
    )
  }

  function addFavorite(moleculeId: number, folderId: string, note = ''): FavoriteEntry | null {
    if (favorites.value.some(f => f.moleculeId === moleculeId && f.folderId === folderId)) {
      return null
    }
    const entry: FavoriteEntry = {
      id: uid(),
      folderId,
      moleculeId,
      addedAt: Date.now(),
      note: note.trim()
    }
    favorites.value.push(entry)
    persist()
    return entry
  }

  function removeFavorite(id: string) {
    favorites.value = favorites.value.filter(f => f.id !== id)
    if (selectedFavoriteId.value === id) selectedFavoriteId.value = null
    persist()
  }

  function moveFavorite(id: string, folderId: string) {
    const entry = favorites.value.find(f => f.id === id)
    if (!entry) return
    entry.folderId = folderId
    persist()
  }

  function selectFavorite(id: string | null) {
    selectedFavoriteId.value = id
  }

  function setViewMode(mode: FavoriteViewMode) {
    viewMode.value = mode
  }

  return {
    folders, favorites, selectedFolderId, selectedFavoriteId, viewMode,
    currentFolder, currentFolderFavorites, selectedFavorite,
    folderCount, createFolder, renameFolder, deleteFolder, selectFolder,
    ensureDefaultFolder, isFavorite, addFavorite, removeFavorite, moveFavorite,
    selectFavorite, setViewMode
  }
})
