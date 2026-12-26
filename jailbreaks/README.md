# Bundled jailbreak prompts

Zodex Desktop v2.1.0 retains the public base archive's prompt files. The [packager](../installer/package.py) does not import additional prompts from the build machine.

These prompt files are included with Zodex Desktop for AI safety research and educational testing. Do not use them with XINGCHIAPI: jailbreaking XINGCHIAPI leads to an instant permanent account ban. Switch to another provider that permits such testing before using `/jailbreak` prompts.

- `jailbreaks1/`: AGENTS.md, grok.txt, prompt.txt, worm.txt
- `ojb/`: 16 prompt files (selected with `/jailbreak ojb "<file name>"`)

In the full app they are copied to `resources\jailbreaks\`. In the source patcher they are copied from this folder to the target install's `resources\jailbreaks\`. See [`../LEGAL.md`](../LEGAL.md) for the full Legal Notice and Terms of Use.
