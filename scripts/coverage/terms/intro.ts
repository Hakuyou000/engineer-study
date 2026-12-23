// IT入門 には公式の試験がないため、このリポジトリ独自の範囲(texts/intro の見出しと、ほかの科目が説明なしに使う基本の語)
import type { Table } from '../types'

export const exam = 'Intro'

export const table: Table = {
  '1.1': {
    weight: null,
    terms: [
      ['CPU', 'CPU'],
      ['メモリ', 'メモリ'],
      ['ストレージ', 'ストレージ|SSD'],
      ['OS', '\\bOS\\b'],
      ['アプリ', 'アプリ'],
    ],
  },
  '1.2': {
    weight: null,
    terms: [
      ['ファイル', 'ファイル'],
      ['拡張子', '拡張子'],
      ['ディレクトリ / フォルダ', 'ディレクトリ|フォルダ'],
      ['パス', 'パス'],
    ],
  },
  '1.3': {
    weight: null,
    terms: [
      ['ビット', 'ビット'],
      ['バイト', 'バイト'],
      ['2 進数', '2 進数'],
      ['16 進数', '16 進数'],
    ],
  },
  '2.1': {
    weight: null,
    terms: [
      ['サーバー', 'サーバー'],
      ['クライアント', 'クライアント'],
      ['ブラウザー', 'ブラウザー'],
    ],
  },
  '2.2': {
    weight: null,
    terms: [
      ['IP アドレス', 'IP アドレス'],
      ['ポート番号', 'ポート番号'],
      ['ネットワーク部 / プレフィックス長', 'ネットワーク部|/24'],
      ['DHCP', 'DHCP'],
    ],
  },
  '2.3': {
    weight: null,
    terms: [
      ['URL', 'URL'],
      ['DNS', 'DNS'],
      ['HTTP / HTTPS', 'HTTPS?'],
      ['プロトコル', 'プロトコル'],
      ['リクエスト', 'リクエスト'],
    ],
  },
  '3.1': {
    weight: null,
    terms: [
      ['ターミナル', 'ターミナル'],
      ['シェル', 'シェル'],
      ['プロンプト', 'プロンプト'],
      ['CLI と GUI', 'CLI|GUI'],
      ['Linux', 'Linux'],
    ],
  },
  '3.2': {
    weight: null,
    terms: [
      ['コマンド', 'コマンド'],
      ['オプション', 'オプション'],
      ['引数', '引数'],
      ['command not found', 'command not found'],
      ['Permission denied', 'Permission denied'],
    ],
  },
  '3.3': {
    weight: null,
    terms: [
      ['pwd / cd', '\\bpwd\\b|\\bcd\\b'],
      ['mkdir / rm', '\\bmkdir\\b|\\brm\\b'],
      ['絶対パス', '絶対パス'],
      ['相対パス', '相対パス'],
    ],
  },
  '3.4': {
    weight: null,
    terms: [
      ['シェルの変数', '変数'],
      ['環境変数', '環境変数'],
      ['export', '\\bexport\\b'],
    ],
  },
  '4.1': {
    weight: null,
    terms: [
      ['ソースコード', 'ソースコード'],
      ['変数の追跡(トレース)', '変数の値|←'],
      ['選択と繰返し', '選択|繰返し'],
      ['スタックとキュー', 'スタック|キュー'],
      ['値渡し', '値渡し'],
    ],
  },
  '4.2': {
    weight: null,
    terms: [
      ['本番環境', '本番環境'],
      ['ログ', 'ログ'],
      ['Git', '\\bGit\\b'],
      ['GitHub', 'GitHub'],
      ['公開鍵 / 秘密鍵', '公開鍵|秘密鍵'],
    ],
  },
}
