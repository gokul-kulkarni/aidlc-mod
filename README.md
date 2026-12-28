# AI-DLC visualizers

<img src="icon.png" alt="" width="96">

See where an [AWS AI-DLC](https://github.com/awslabs/aidlc-workflows) workflow stands, and when it
is waiting on you. An unofficial project, not affiliated with AWS. Built and tried against AI-DLC
2.12.0; it reads the files that version writes, so a later release may need changes.

Both views only read `aidlc/`; neither writes to your project.

![The Orca panel with sample data: questions waiting, stage files, and an approval](screenshots/panel.png)

## Claude Code mod

A pane (`/aidlc-pane`), a status line and a toast. At a Claude Code terminal prompt:

```
/plugin install aidlc-view --marketplace gokul-kulkarni/aidlc-mod
```

Answer `y` to add the marketplace, then choose a scope.

## Orca plugin

A sidebar panel with stages, files and activity, a status bar item and desktop notifications,
across local workspaces. Questions and artifacts open in Orca's editor. Needs Orca 1.4.300 or later.

```sh
orca plugin install gokul-kulkarni/aidlc-mod
```

Orca lists the access it asks for and the command to approve it. It runs its own Node process with
your account's access, reads your workspaces and terminals, shows notifications, and uses
workspace write access to switch workspace and open files.

## Development

Both use the same parser and turn rule, from `src/`. After editing them:
`cp src/{core,review,turn}.ts claude-mod/aidlc-view/hooks/`

```sh
orca plugin test ./src   # not `.`, which would also pick up the mod's tests
claude plugin test ./claude-mod/aidlc-view
```

## License

[MIT](LICENSE)

## Layout

The Orca plugin is the repository root (`orca-plugin.json`, `src/`, `sample/`), as Orca requires
for listing. The Claude Code mod is in `claude-mod/aidlc-view/`.
