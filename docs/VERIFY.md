# Inspect and build v2.1.3

Read [the wizard](../installer/ZodexSetupWizard.cs), [extraction and shortcut logic](../installer/ZodexSetupEngine.cs), [compiler script](../installer/build-setup.ps1) and [packaging script](../installer/package.py) before running the installer. The manual ZIP is the same payload without the wizard. Setup is unsigned. Do not disable Windows protections.

Download `SHA256SUMS.txt` and your chosen file from the versioned GitHub release. In PowerShell compare the corresponding hash before running anything. Stop if it differs.

```powershell
Get-FileHash .\Zodex-Setup-v2.1.3-win64.exe -Algorithm SHA256
Get-FileHash .\Zodex-Desktop-v2.1.3-win64.zip -Algorithm SHA256
Get-Content .\SHA256SUMS.txt
```

To rebuild, check out the v2.1.3 tag and download the [v2.0.0 manual ZIP](https://github.com/C00lkidReal/Zodex/releases/tag/v2.0.0) to the repository root. Use Windows, Python 3.10+ and the .NET Framework 4.x compiler. From the root:

```powershell
python installer/package.py .\Zodex-Desktop-v2.0.0-win64.zip
.\installer\build-setup.ps1 -Zip .\Zodex-Desktop-v2.1.3-win64.zip
```

The packager verifies the public base ZIP, replaces listed app modules, and adds the listed Skydive files. It does not need a local installation or user profile. The compiled installer is under `installer/dist`. Compiler timestamps and compression versions can change output hashes. This is not a source build of the precompiled runtime. Review [Skydive](../sky/) before enabling voice: it can use the microphone, send screen contents to your configured provider and interact with your desktop.
