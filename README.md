# Margin

A Chrome extension by [pyang6688](https://github.com/pyang6688) for reading long ChatGPT conversations.

**Keep a definition beside a proof, compare two answers, or fold a side question without losing your place.**

[Get Margin 1.1 from Releases](https://github.com/pyang6688/Margin/releases) · [Report an issue](https://github.com/pyang6688/Margin/issues)

## Install

1. Open [Releases](https://github.com/pyang6688/Margin/releases) and download the **Margin** ZIP under **Assets**. The named extension ZIP contains the full source and the bundled KaTeX license.
2. Unzip it into a folder you can keep in place.
3. In desktop Chrome, open `chrome://extensions` and enable **Developer mode**.
4. Click **Load unpacked** and choose the folder containing `manifest.json`.
5. Refresh [ChatGPT](https://chatgpt.com) and open a saved conversation. To try the controls offline, click the extension icon and choose **Open practice chat**.

## Reading tools

| Action | What it does |
| --- | --- |
| Split | Read two parts of one chat with independent scrolling. Drag the divider or switch to a stacked view. |
| Pin | Keep an answer in the reference pane while the chat scrolls. |
| Collapse | Fold a question and its reply into one row. Margin remembers it after a restart. |
| Peek | Read a folded exchange temporarily. Use **Expand** to keep it open. |
| Hide exchange | Remove a pair from view and restore it later from **Hidden exchanges**. |
| Delete Q&A | Remove the pair from both panes and the jump list. Use **Undo** within eight seconds. |
| Edit locally | Save a personal revision with math support. Use **Restore original** to undo it. |

## Privacy and backups

**Changes apply to the local view.** ChatGPT keeps its original messages and can still use them as context. Margin needs access to the loaded chat on `chatgpt.com` to show the reading controls. It stores chat and message identifiers, layout preferences, removal records and any edits you save in the current Chrome profile. It has no analytics, API key or separate server.

Use **Export JSON** before changing installations. Backups can contain private edits and identifiers. Keep them private. To update an unpacked copy, replace the files in the existing folder, click **Reload** on the extension card and refresh ChatGPT.

In long threads, scroll the original chat to load older answers. ChatGPT layout changes can affect message detection.

Margin is an independent extension and is unaffiliated with OpenAI.
