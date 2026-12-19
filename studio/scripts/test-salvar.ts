// Regression for edits arriving while a previous save is still in progress.
import 'fake-indexeddb/auto';
import {strict as assert} from 'node:assert';
import {useApp} from '../src/core/store';
import {blankProject} from '../src/content/projects';
import {loadProject,listProjects} from '../src/io/db';

const app=useApp.getState;
const p=blankProject('Base');
await app().openProject(p);
const rename=(name:string)=>app().mutate('Nome',q=>{q.name=name});
rename('Primeira');const saved=app().saveNow();
rename('Segunda');await saved;
assert.equal((await loadProject(p.id))?.name,'Primeira');
assert.equal(app().dirty,true);
await app().closeProject();
assert.equal((await loadProject(p.id))?.name,'Segunda');
await app().openProject((await loadProject(p.id))!);
rename('Terceira');const a=app().saveNow();
rename('Quarta');const b=app().saveNow();
await Promise.all([a,b]);
assert.equal(app().dirty,false);assert.equal(app().saving,false);
assert.equal((await loadProject(p.id))?.name,'Quarta');
assert.equal((await listProjects()).length,1);
console.log('OK: newer edit stays dirty, close persists it, concurrent saves finish in order.');