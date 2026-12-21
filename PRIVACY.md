# Margin privacy policy

Version 1.2.2 · 21 December 2026 · [pyang6688](https://github.com/pyang6688)

Margin runs locally in your browser. Its developer receives no conversation content, account information, analytics or usage reports from the extension.

## Site access

Margin runs its reading controls on `https://chatgpt.com/*`. It reads the loaded conversation, including questions, answers, the conversation path and message identifiers, to pair messages and show a second view. The reference pane uses a temporary in-memory copy of loaded content. When message IDs are missing, Margin derives a short identifier from the question and its occurrence count.

The optional **Two live tabs in Chrome** command opens the current conversation URL in a second tab. ChatGPT then loads that page as usual. Margin does not send prompts or change your account history.

The offline practice chat copies a sample question to the clipboard only when you click its **Copy** button. Margin does not read the clipboard.

## Local storage

Chrome’s local extension storage holds conversation and message identifiers, layout preferences, pins, fold and hide settings, records of removed pairs, and the text of any edits you choose to save. Margin does not automatically save a transcript. It uses no external analytics, advertising, remote scripts or cloud synchronization.

Edits and hidden items are local to the Chrome profile. They are not a privacy barrier. People with access to that profile may see them. Local edits appear on the ChatGPT page. Disabling the extension can reveal the original messages.

## Control over your data

- **Restore original** discards a local edit. **Reset this chat** clears view preferences, pins, folds, hidden items and local edits while retaining removal records.
- **Delete Q&A** removes a pair from Margin’s view and discards its saved local edits after confirmation if there are any. Margin saves the identifiers needed to remember the removal. The original chat remains on ChatGPT.
- **Export JSON** creates a local backup of settings, identifiers and edits. **Import JSON** reads a file you select and asks before applying it. Backups can include sensitive text. Delete unwanted files separately.
- Uninstalling Margin clears its Chrome extension storage. It does not delete exported backups or your ChatGPT conversations.

For questions, use [GitHub Issues](https://github.com/pyang6688/Margin/issues). Issues are public. Please omit private messages, chat links, identifiers and backup files.
