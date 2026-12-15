const fs=require('node:fs'),{execFileSync}=require('node:child_process');
// Protect access before writing secret/private bytes. Windows chmod alone does
// not establish the required NTFS permissions. Unknown explicit grants fail.
function protect(file){
 if(!fs.existsSync(file))fs.closeSync(fs.openSync(file,'wx',0o600));
 if(process.platform!=='win32'){fs.chmodSync(file,0o600);return;}
 const csv=execFileSync('whoami.exe',['/user','/fo','csv','/nh'],{windowsHide:true,encoding:'utf8'}).trim();
 const sid=csv.split(',').at(-1).replace(/^"|"$/g,'');if(!/^S-1-5-\d+(?:-\d+)+$/.test(sid))throw Error('Current Windows identity unavailable');
 execFileSync('icacls.exe',[file,'/inheritance:r','/grant:r',`*${sid}:(F)`,'*S-1-5-18:(F)','*S-1-5-32-544:(F)'],{windowsHide:true,stdio:['ignore','pipe','pipe']});
 const literal=file.replace(/'/g,"''"),script=`$ErrorActionPreference='Stop'; $actual=Get-Acl -LiteralPath '${literal}'; if(!$actual.AreAccessRulesProtected){throw 'Private ACL not protected'}; foreach($entry in $actual.Access){$entrySid=$entry.IdentityReference.Translate([System.Security.Principal.SecurityIdentifier]).Value; if($entrySid -notin @('${sid}','S-1-5-18','S-1-5-32-544')){throw 'Unexpected private file permission'}}`;
 try{execFileSync('powershell.exe',['-NoProfile','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],{windowsHide:true,stdio:['ignore','pipe','pipe']});}catch{throw Error('Private file permissions could not be verified');}
}
module.exports={protect};
