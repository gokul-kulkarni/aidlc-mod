# AI-DLC for Orca

A right-sidebar panel and status bar item showing where [AWS AI-DLC](https://github.com/awslabs/aidlc-workflows)
stands: phases, stages, what it is waiting on, sensors and recent activity, for every local
workspace. A notification fires when a workflow starts waiting on you.

It lists the workflow's artifacts and opens them in Orca's editor, including the questions file
it is waiting on. It never writes files. SSH and paired-server workspaces are not shown.

```sh
orca plugin test .
orca plugin dev load .     # prints the access asked for; re-run with --approve <fingerprint>
```
