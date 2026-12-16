// Legacy command retained for compatibility; no eight-product limit.
// Use --apply to record the current documented per-product decisions.
require('./apply-adult-platform-decisions.cjs').main().catch(e=>{console.error('Reviewed platform release stopped: '+e.name);process.exitCode=2;});
