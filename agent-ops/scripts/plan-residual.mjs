import { readFile } from 'node:fs/promises';
import { ResidualPlanner } from '../src/residual-planner.mjs';
import { HybridResidualPlanner } from '../src/residual-hybrid.mjs';
import { residualScenario, mutateResidual } from '../research/residual-scenarios.mjs';
import { denseResidual } from '../research/residual-hybrid-scenarios.mjs';

const args=process.argv.slice(2),value=key=>args[args.indexOf(key)+1];
try {
  let workflow;
  if(args.includes('--demo-dense'))workflow=denseResidual(48,'multiple_resources',1);
  else if(args.includes('--demo'))workflow=mutateResidual(residualScenario(0).workflow,'unknown');
  else if(args.includes('--input')) {
    const raw=await readFile(value('--input'),'utf8');
    if(Buffer.byteLength(raw)>262144)throw Error('Workflow input exceeds 256 KiB');
    workflow=JSON.parse(raw);
  } else throw Error('Use --demo, --demo-dense or --input workflow.json; optionally --strategy full_exact');
  const strategy=args.includes('--strategy')?value('--strategy'):'hybrid_adaptive';
  const planner=strategy==='hybrid_adaptive'?new HybridResidualPlanner():new ResidualPlanner({strategy});
  const result=await planner.plan(workflow);
  console.log(JSON.stringify(result,null,2));
  if(result.status==='hold')process.exitCode=2;
} catch(error) {console.error(error.message);process.exitCode=1;}
