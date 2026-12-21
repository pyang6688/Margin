# Margin

**Read two parts of one ChatGPT conversation at once.** Keep a definition beside a proof, compare two answers, or tuck a side question away without losing your place.

[Download Margin 1.2.2](https://github.com/pyang6688/Margin/raw/refs/heads/main/dist/Margin-1.2.2.zip) · [Privacy](PRIVACY.md) · [Report an issue](https://github.com/pyang6688/Margin/issues) · By [pyang6688](https://github.com/pyang6688)

**New in 1.2.2** — When you scroll up, older Q&As stay collapsed as ChatGPT reloads them. Margin also avoids moving the page when your reading position is already correct.

## Install in desktop Chrome

1. Download [Margin-1.2.2.zip](https://github.com/pyang6688/Margin/raw/refs/heads/main/dist/Margin-1.2.2.zip) and extract it to a folder you can keep in place.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select the folder containing `manifest.json`. If you cloned this repository, choose the [extension](extension) folder.
4. Refresh [ChatGPT](https://chatgpt.com) and open a saved conversation. To try Margin offline, open the extension popup and click **Open practice chat**.

Margin runs in Chrome 120 or later. It needs no API key or separate server.

## Read a long thread

Each expanded exchange has two sets of controls. Use the one next to **Copy** under your prompt or the one at the end of the answer. Both control the same Q&A. When ChatGPT has no action row, Margin puts its controls just below the message. In narrow panes, hover over an icon to see its label.

- **Pin** keeps one exchange in a reference pane while the original chat scrolls independently. **Split** opens a reference view of the loaded conversation. Use **All exchanges** to leave a pin.
- Drag the divider to resize the panes, double-click to equalize them, or focus it and press the arrow keys. Switch between side-by-side and stacked layouts from the pane toolbar.
- **Collapse** folds a question and its answer into one row. **Peek** opens it temporarily. **Expand** keeps it open. Margin remembers folds when you reopen a saved chat in the same Chrome profile.
- The **•••** menu lets you edit a question or answer locally. Local edits support math, and **Restore original** brings back the original rendering.

## Remove a Q&A from view

| Action | What remains visible | How to bring it back |
| --- | --- | --- |
| Collapse | A single row | Click **Peek** or **Expand** |
| Hide exchange | No row | Open **Hidden exchanges** and restore it |
| Delete Q&A | No row | Click **Undo** while the notice is visible, for up to eight seconds |

**Delete Q&A only changes your local view.** ChatGPT keeps the original messages and can still use them as context. Margin removes the pair from both panes and the jump list. It keeps the removal across restarts and **Reset this chat**. If the pair has local edits, Margin asks before discarding them. Use **Hide exchange** when you may want to restore it later.

## Update or back up

Use **Export JSON** in the popup before changing installations. Keep this file private because it can contain edits and chat identifiers. To update in place, replace the contents of the folder Chrome already loads, click **Reload** on the extension card, and refresh ChatGPT. **Import JSON** restores saved settings and preserves existing removals.

Only loaded messages are available to the reader. In a long thread, scroll the original chat to load an earlier answer. ChatGPT layout changes may affect message detection. If message IDs are unavailable, repeated identical questions can be ambiguous.

## Source

The [extension](extension) folder runs as distributed. Run `python3 package.py` from the repository root to rebuild the ZIP. The script uses the Python standard library. The bundled [KaTeX license](extension/vendor/KaTeX-LICENSE.txt) covers the math renderer and its auto-render plugin.
