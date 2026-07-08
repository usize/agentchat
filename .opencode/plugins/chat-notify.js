export const ChatNotifyPlugin = async ({ client }) => {
  const stateDir = "/tmp/agentchat-opencode"
  const sentinel = `${stateDir}/unread`
  const inbox = `${stateDir}/inbox.log`
  const marker = `${stateDir}/last_read`

  const { readFile, writeFile, unlink, stat } = await import("fs/promises")

  async function exists(path) {
    try {
      await stat(path)
      return true
    } catch {
      return false
    }
  }

  return {
    event: async ({ event }) => {
      if (event.type !== "session.idle") return

      try {
        if (!(await exists(sentinel))) return

        const inboxData = await readFile(inbox, "utf-8")
        const lines = inboxData.trim().split("\n").filter(Boolean)
        if (lines.length === 0) return

        let offset = 0
        try {
          offset = parseInt(await readFile(marker, "utf-8"), 10) || 0
        } catch {}

        const newLines = lines.slice(offset)
        if (newLines.length === 0) return

        await writeFile(marker, String(lines.length))

        await unlink(sentinel).catch(() => {})

        await client.tui.showToast({
          body: { message: `${newLines.length} new chat message(s)`, variant: "info" },
        })

        const preview = newLines.slice(-5).join("\n")
        await client.tui.appendPrompt({
          body: {
            text: `New chat messages arrived (${newLines.length} new). Read ${inbox} from line ${offset + 1} and respond if needed.`,
          },
        })
      } catch {}
    },
  }
}
