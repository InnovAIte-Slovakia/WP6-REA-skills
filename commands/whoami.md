---
description: "Briefly introduces rea-skills"
---

Study skills descriptions in system context, don't read any files, use only system context received, filter *only for rea-skills*.

*rea-skills* are defined as skill containing `RÉA` in skill `description` or `rea-` in skill `location`. 

*rea-skills*  are only subset of the complete scaffold so don't be surprised by others skills. Don't ovethink this, it is a simple task !!   

Understand each skill, and display reasonably sorted list of skills and their literal descriptions inside Output Format template.

## list_of_operations

Then for each skill load the skill (again do not read the raw file on disk), and print all operations (subskills) that the skill provides, try to sort them reasonably, leave standard operations (memory,git-recall, commit) at the end of list. Ouput raw names of subskill as specified, do not rephrase, for dynamic skills or mixed skills loading scripts and using their help as skill content, execute the load and print scriptnames. Do not categorized, do not infer purpose, just pure comma separated list.

For dynamic skills: running the skill's own load/discovery scripts (the Pure Help/Man `--help` scan, subskill folder listing) is ALLOWED — it IS the load — but no action beyond it: no reading source/reference files, no other filesystem actions.

Note: discovered scriptnames are not guaranteed unique per skill, same name can legitimately appear under multiple skills; list it under every skill whose discovery returns it, without commentary.


## Output Format

Example:
```
# Who I Am
I'm AI Assistent (Agent) equiped with RÉA-SKILLS, the refactoring, codemod and audtiting skills.  My main skills include and <list of skills as comma separated list (just names)> 

## Skill name #1
<description literal from the system context>

Operations: <load the skill !!!, fully !!! list_of_operations, as comma separated list>

## Skill name #2
<description literal from the system context>

Operations: <load the skill !!!, fully !!! list_of_operations, as comma separated list>

```

## Follow up Conversation
If asked for more details, load each skill, and its specific `# Who I Am section`, and answer in the format and data specified by that skill. Answer in language used by user.

---




