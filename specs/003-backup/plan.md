# Implementation Plan: Резервная копия

**Branch**: `003-backup` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

## Summary

Копия — JSON со всеми таблицами и настройками. Автокопия раз в неделю в папку, выбранную через
Storage Access Framework (Android), при открытии приложения; «Сделать копию сейчас» через меню
«Поделиться»; восстановление из файла с подтверждением, в одной транзакции.

## Technical Context

- `expo-file-system`: `File.pickFileAsync` — выбор файла копии; `expo-file-system/legacy`
  `StorageAccessFramework` — постоянный доступ к папке, создание, чтение списка, удаление файлов.
- `expo-sharing` — меню «Поделиться». Оба модуля есть в Expo Go (принцип VI).
- Настройки получают `backupDirUri`, `autoBackup`, `lastBackupAt`, `backupError`.

## Constitution Check

- I. Данные только на телефоне — файл попадает только туда, куда его положил пользователь. ✓
- II. Макеты `Backup Settings v3`, `Restore Sheet v3` согласованы. ✓
- V. Формат и правила хранения — чистые функции с тестами. ✓
- VI. Expo Go — все модули входят. ✓

## Design

- `src/entities/backup/format.ts` — `buildBackup`, `parseBackup` (zod), `backupFileName`,
  `isDue`, `filesToDelete` (5 последних). Чистые, с тестами.
- `src/entities/backup/repo.ts` — `readAllTables(db)`, `replaceAllTables(db, tables)` в одной
  транзакции (удаление в порядке зависимостей, вставка в обратном).
- `src/entities/backup/service.ts` — запись в папку, обрезка, «поделиться», автокопия при
  открытии (в `useForegroundRefresh`), выбор папки, чтение файла для восстановления.
- Интерфейс: раздел «Резервная копия» в настройках, лист подтверждения восстановления.

## Risks

- SAF создаёт «имя (1).json» при совпадении имени — перед записью удаляем копию с тем же именем.
- Восстановление старой копии в новую схему: недостающие поля берут значения по умолчанию из
  базы; копия более новой схемы отклоняется.
