import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { exportSettings, importSettings } from './settings'
import { mergeHistory } from './merge'
import type { Attempt, Card, DrillAttempt } from './types'

interface Schema extends DBSchema {
  attempts: { key: number; value: Attempt; indexes: { questionId: string } }
  cards: { key: string; value: Card }
  drills: { key: number; value: DrillAttempt }
  /** 以前の「この問題に指摘する」の保存先。機能はなくしたが、DB の版を変えないために残す。読み書きしない */
  flags: { key: string; value: unknown }
}

export interface Backup {
  version: 1
  exportedAt: string
  attempts: Attempt[]
  cards: Card[]
  drills: DrillAttempt[]
  /** 以前のバックアップにある、問題への指摘。今は読まずに無視する */
  flags?: unknown
  /** 画面の設定(出題範囲、表示など)。以前のバックアップにはない */
  settings?: Record<string, string>
}

let dbp: Promise<IDBPDatabase<Schema>> | null = null

function db() {
  dbp ??= openDB<Schema>('sre-drill', 2, {
    upgrade(d, oldVersion) {
      if (oldVersion < 1) {
        d.createObjectStore('attempts', { keyPath: 'id', autoIncrement: true }).createIndex('questionId', 'questionId')
        d.createObjectStore('cards', { keyPath: 'questionId' })
        d.createObjectStore('drills', { keyPath: 'id', autoIncrement: true })
      }
      if (oldVersion < 2) d.createObjectStore('flags', { keyPath: 'questionId' })
    },
  })
  return dbp
}

export async function loadAll() {
  const d = await db()
  const [attempts, cards, drills] = await Promise.all([d.getAll('attempts'), d.getAll('cards'), d.getAll('drills')])
  return { attempts, cards, drills }
}

export async function saveAttempt(attempt: Attempt, card: Card) {
  const d = await db()
  const tx = d.transaction(['attempts', 'cards'], 'readwrite')
  await Promise.all([tx.objectStore('attempts').add(attempt), tx.objectStore('cards').put(card), tx.done])
}

export async function saveCard(card: Card) {
  await (await db()).put('cards', card)
}

export async function saveDrill(a: DrillAttempt) {
  await (await db()).add('drills', a)
}

export async function exportAll(): Promise<Backup> {
  return { version: 1, exportedAt: new Date().toISOString(), ...(await loadAll()), settings: exportSettings() }
}

export interface ImportResult {
  attempts: number
  cards: number
  drills: number
  settings: number
}

/**
 * バックアップを今の履歴に合わせ込む。今の履歴は消さない(合わせ方は merge.ts)。
 * 設定は、この端末にまだないものだけ戻す。以前のバックアップの指摘(flags)は無視する。
 */
export async function importAll(b: Backup): Promise<ImportResult> {
  if (b.version !== 1 || !Array.isArray(b.attempts) || !Array.isArray(b.cards) || !Array.isArray(b.drills)) {
    throw new Error('このファイルは、このアプリのバックアップの形式ではありません')
  }
  const d = await db()
  const tx = d.transaction(['attempts', 'cards', 'drills'], 'readwrite')
  const [attempts, cards, drills] = await Promise.all([
    tx.objectStore('attempts').getAll(),
    tx.objectStore('cards').getAll(),
    tx.objectStore('drills').getAll(),
  ])
  const add = mergeHistory({ attempts, cards, drills }, b)
  for (const a of add.attempts) await tx.objectStore('attempts').add(a)
  for (const c of add.cards) await tx.objectStore('cards').put(c)
  for (const x of add.drills) await tx.objectStore('drills').add(x)
  await tx.done
  // 履歴を入れ終えてから設定を戻す(履歴の読み込みに失敗したときは、設定も変えない)
  const settings = importSettings(b.settings, localStorage, { overwrite: false })
  return { attempts: add.attempts.length, cards: add.cards.length, drills: add.drills.length, settings }
}

export async function clearAll() {
  const d = await db()
  await Promise.all([d.clear('attempts'), d.clear('cards'), d.clear('drills'), d.clear('flags')])
}
