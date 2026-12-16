[Setup]
AppId=org.adrtoolkit.observatory
AppName=ADR Observatory
AppVersion={#Version}
DefaultDirName={localappdata}\Programs\ADR Observatory
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
DisableProgramGroupPage=yes
WizardStyle=modern
OutputDir={#Output}
OutputBaseFilename={#BaseName}
Compression=lzma2/fast
SolidCompression=yes
UninstallDisplayIcon={app}\ADR Observatory.exe
[Files]
Source: "{#Stage}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
[Icons]
Name: "{userprograms}\ADR Observatory"; Filename: "{app}\ADR Observatory.exe"
[Run]
Filename: "{app}\ADR Observatory.exe"; Description: "Open ADR Observatory"; Flags: postinstall nowait skipifsilent
