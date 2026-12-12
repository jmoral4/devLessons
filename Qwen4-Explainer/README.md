# Inside Qwen4

Open [index.html](index.html) directly. The 16 pages, diagrams, search and teaching experiments work offline. External research and implementation links need internet access. No model weights are included.

The scope is the publicly documented Qwen4-35B-A3B checkpoint, reviewed December 11, 2026. See [Model reference](reference.html) for the source trail, counting conventions and a worked request.

Start with [One prediction](primer.html) for a worked introduction. Readers new to LLMs can then work through four foundations pages ([math](math.html), [neural networks](networks.html), [sequence models](sequences.html), [hardware & scale](systems.html)) before the Qwen4 chapters. Each chapter opens with links to the foundations sections it relies on; the list lives in `prereqs` in build.py. Expand the technical sections for derivations and implementation details.

## Editing

Edit the UTF-8 fragments in chapters/ and run `python build.py` from this folder. Python 3.10+ with its standard library is sufficient. The script regenerates the HTML pages and search.js. Shared styles and client behavior live in guide.css and guide.js.

## Testing

With Playwright for Node and its Chromium browser available, run `node check.cjs`. The optional check opens local files at 1440 and 390 pixels, checks page overflow, internal targets and SVG text bounds, exercises controls, and checks selected numerical outputs. It does not fetch upstream sources or run the model.

## Static hosting

Copy the sixteen root HTML files, guide.css, guide.js, search.js and mark.svg into one directory. Paths are relative. Run `python build.py --zip` to regenerate the archive with only these runtime files.
