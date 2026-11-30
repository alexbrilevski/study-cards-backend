# Extends the sample data to 48 packs with 0..30 cards each.
# Idempotent: keeps the base data (packs 1-24, cards 1-30, grades 1-19) and regenerates the rest.
# Usage: python3 gen2.py <sample-data dir>
import json, sys, os, random
os.chdir(sys.argv[1])
rnd = random.Random(42)
def L(f): return json.load(open(f))
def S(f, d):
    with open(f, 'w') as fh: json.dump(d, fh, indent=2, ensure_ascii=False); fh.write('\n')
oid = lambda p, n: {"$oid": f"{p}{n:021d}"}
num = lambda o: int(o['$oid'][3:])
dt = lambda s: {"$date": f"2026-{s}T10:00:00.000Z"}

users, packs, cards, grades = L('users.json'), L('packs.json'), L('cards.json'), L('grades.json')
packs = [p for p in packs if num(p['_id']) <= 24]
cards = [c for c in cards if num(c['_id']) <= 30]
grades = [g for g in grades if num(g['_id']) <= 19]
uname = {u['_id']['$oid']: u['name'] for u in users}
U = {'admin': 1, 'alice': 2, 'bob': 3, 'charlie': 4, 'diana': 5, 'eve': 6}

# (pack no, owner, private, name, cover seed, created)
new_packs = [
    (25, 'alice',   False, 'Python basics',               'python',   '10-16'),
    (26, 'alice',   False, 'Vue.js fundamentals',         'vue',      '10-17'),
    (27, 'bob',     False, 'German numbers',              'german',   '10-18'),
    (28, 'bob',     False, 'French greetings',            '',         '10-18'),
    (29, 'charlie', False, 'Multiplication table 6-9',    'mult',     '10-19'),
    (30, 'charlie', False, 'Roman numerals',              'roman',    '10-20'),
    (31, 'charlie', False, 'World history dates',         'history',  '10-21'),
    (32, 'diana',   False, 'Design patterns',             'patterns', '10-22'),
    (33, 'diana',   False, 'Networking & OSI model',      'network',  '10-23'),
    (34, 'diana',   False, 'Data structures',             'ds',       '10-24'),
    (35, 'admin',   False, 'VS Code shortcuts',           'vscode',   '10-25'),
    (36, 'admin',   False, 'MongoDB queries',             'mongo',    '10-26'),
    (37, 'admin',   False, 'Web security basics',         'security', '10-27'),
    (38, 'eve',     False, 'Japanese hiragana',           'japan',    '10-28'),
    (39, 'alice',   False, 'Greek alphabet',              'greek',    '10-29'),
    (40, 'bob',     False, 'US state capitals',           'usa',      '10-30'),
    (41, 'charlie', False, 'Physics constants',           'physics',  '11-01'),
    (42, 'diana',   False, 'Kubernetes basics',           'k8s',      '11-02'),
    (43, 'alice',   False, 'Morse code',                  '',         '11-03'),
    (44, 'bob',     False, 'Animal sounds',               'animals',  '11-04'),
    (45, 'diana',   True,  'Interview prep',              '',         '11-05'),
    (46, 'admin',   False, 'Coming soon',                 '',         '11-06'),
    (47, 'charlie', False, 'Binary & hex',                'binary',   '11-07'),
    (48, 'eve',     True,  'Eve scratchpad',              '',         '11-08'),
]

# ---------- content: pack no -> list of (question, answer) to ADD ----------
C = {}
C[1] = [  # JS basics: 10 -> 30
    ('What does `Array.prototype.filter` return?', 'A new array with elements that pass the test'),
    ('What is `typeof []`?', '"object"'),
    ('How to check if a value is an array?', '`Array.isArray(value)`'),
    ('What is the spread operator?', '`...` expands an iterable into individual elements'),
    ('What is destructuring?', 'Unpacking values from arrays or properties from objects into variables'),
    ('What is `0.1 + 0.2 === 0.3`?', 'false (floating point precision)'),
    ('What does `Object.freeze` do?', 'Makes an object shallowly immutable'),
    ('What is a template literal?', 'A string in backticks supporting `${}` interpolation'),
    ('What does `async` before a function do?', 'Makes it always return a Promise'),
    ('What is `undefined` vs `null`?', '`undefined` = not assigned, `null` = intentionally empty'),
    ('What does `Array.prototype.reduce` do?', 'Reduces an array to a single value with an accumulator'),
    ('What is optional chaining?', '`a?.b` returns undefined instead of throwing if `a` is nullish'),
    ('What is nullish coalescing?', '`a ?? b` returns `b` only if `a` is null or undefined'),
    ('What is a Symbol?', 'A unique and immutable primitive value'),
    ('What does `JSON.stringify` do?', 'Converts a value to a JSON string'),
    ('What is the difference between `slice` and `splice`?', '`slice` copies, `splice` mutates the array'),
    ('What is a generator function?', 'A `function*` that can pause with `yield`'),
    ('What does `Promise.all` do?', 'Resolves when all promises resolve, rejects on the first rejection'),
    ('What is event bubbling?', 'Events propagate from the target up through its ancestors'),
    ('What is strict mode?', '`"use strict"` opts into a restricted, safer variant of JS'),
]
C[2] = [
    ('What does useState return?', 'A tuple: current state and a setter'),
    ('What does useRef return?', 'A mutable object `{ current }` persisted across renders'),
    ('When does useEffect cleanup run?', 'Before the next effect and on unmount'),
    ('What is useCallback for?', 'Memoizing a function reference between renders'),
    ('What does useContext do?', 'Reads the nearest value of a React context'),
    ('What is useReducer?', 'State management with a reducer function, like a mini Redux'),
    ('Rules of hooks?', 'Call only at the top level and only from React functions'),
    ('What does useLayoutEffect differ in?', 'Runs synchronously after DOM mutations, before paint'),
    ('What is a custom hook?', 'A function starting with `use` that calls other hooks'),
    ('What is useId for?', 'Generating stable unique ids for accessibility attributes'),
]
C[3] = [('Call the dentist', 'Tuesday 9:00'), ('Renew passport', 'Before December')]
verbs = ['be was/were been', 'begin began begun', 'break broke broken', 'bring brought brought', 'buy bought bought',
         'choose chose chosen', 'come came come', 'do did done', 'drink drank drunk', 'drive drove driven',
         'eat ate eaten', 'fall fell fallen', 'feel felt felt', 'find found found', 'fly flew flown',
         'forget forgot forgotten', 'give gave given', 'know knew known', 'leave left left', 'make made made',
         'meet met met', 'pay paid paid', 'run ran run', 'say said said', 'see saw seen', 'sing sang sung',
         'speak spoke spoken', 'write wrote written']
C[4] = [(v.split(' ', 1)[0], ' / '.join(v.split(' ', 1)[1].split())) for v in verbs]
caps = [('France', 'Paris'), ('Germany', 'Berlin'), ('Italy', 'Rome'), ('Spain', 'Madrid'), ('Portugal', 'Lisbon'),
        ('Japan', 'Tokyo'), ('China', 'Beijing'), ('India', 'New Delhi'), ('Brazil', 'Brasília'), ('Argentina', 'Buenos Aires'),
        ('Canada', 'Ottawa'), ('Mexico', 'Mexico City'), ('Egypt', 'Cairo'), ('Kenya', 'Nairobi'), ('Nigeria', 'Abuja'),
        ('Turkey', 'Ankara'), ('Poland', 'Warsaw'), ('Norway', 'Oslo'), ('Sweden', 'Stockholm'), ('Finland', 'Helsinki'),
        ('Greece', 'Athens'), ('South Korea', 'Seoul'), ('Vietnam', 'Hanoi'), ('Thailand', 'Bangkok'), ('Peru', 'Lima'),
        ('Chile', 'Santiago'), ('New Zealand', 'Wellington'), ('Morocco', 'Rabat'), ('Switzerland', 'Bern')]
C[5] = [(f'Capital of {c}?', a) for c, a in caps]
C[6] = [
    ('What is `never`?', 'A type with no values, e.g. a function that always throws'),
    ('What is a union type?', '`A | B` — a value of either type'),
    ('What is an intersection type?', '`A & B` — a value with members of both types'),
    ('What does `Partial<T>` do?', 'Makes all properties of T optional'),
    ('What does `Pick<T, K>` do?', 'Creates a type with only keys K from T'),
    ('What does `Omit<T, K>` do?', 'Creates a type without keys K'),
    ('What does `Record<K, V>` mean?', 'An object type with keys K and values V'),
    ('What is a type guard?', 'A check that narrows a type, e.g. `x is string`'),
    ('`interface` vs `type`?', 'Interfaces can be merged and extended; types support unions and mapped types'),
    ('What is `keyof`?', 'Produces a union of the keys of a type'),
    ('What is a generic?', 'A type parameter, e.g. `function id<T>(x: T): T`'),
    ('What does `readonly` do?', 'Prevents reassignment of a property'),
    ('What is `as const`?', 'A const assertion that infers the narrowest literal types'),
    ('What does `ReturnType<F>` do?', 'Extracts the return type of a function type'),
]
C[9] = [
    ('What does `flex-wrap: wrap` do?', 'Lets flex items wrap onto multiple lines'),
    ('What does `flex: 1` mean?', '`flex-grow: 1; flex-shrink: 1; flex-basis: 0%`'),
    ('Main axis in `flex-direction: column`?', 'Vertical'),
    ('What does `gap` do?', 'Sets spacing between rows and columns'),
    ('How to define 3 equal columns in Grid?', '`grid-template-columns: repeat(3, 1fr)`'),
    ('What does `grid-area` do?', 'Places an item in a named area or row/column span'),
    ('What does `align-self` do?', 'Overrides align-items for a single item'),
    ('What does `order` do?', 'Changes the visual order of a flex/grid item'),
    ('What does `minmax(200px, 1fr)` mean?', 'Track is at least 200px, at most 1fr'),
    ('`auto-fill` vs `auto-fit`?', '`auto-fit` collapses empty tracks, `auto-fill` keeps them'),
    ('What does `place-items: center` do?', 'Shorthand for align-items and justify-items center'),
    ('What does `justify-content: space-between` do?', 'Distributes items with first/last at the edges'),
]
C[10] = [
    ('What is `require` vs `import`?', 'CommonJS vs ES modules'),
    ('What is the `fs` module?', 'File system API'),
    ('What is `__dirname`?', 'Directory of the current module (CommonJS)'),
    ('What is a Buffer?', 'A fixed-size chunk of binary data'),
    ('What is a stream?', 'An abstraction for reading/writing data piece by piece'),
    ('What does `npm ci` do?', 'Clean install exactly from the lockfile'),
    ('What is `EventEmitter`?', 'A class for emitting and listening to named events'),
    ('What does `process.nextTick` do?', 'Schedules a callback before other queued I/O'),
]
es = [('adiós', 'goodbye'), ('por favor', 'please'), ('sí', 'yes'), ('agua', 'water'), ('casa', 'house'),
      ('perro', 'dog'), ('gato', 'cat'), ('libro', 'book'), ('rojo', 'red'), ('azul', 'blue'), ('verde', 'green'),
      ('uno', 'one'), ('dos', 'two'), ('tres', 'three'), ('buenos días', 'good morning'), ('buenas noches', 'good night'),
      ('amigo', 'friend'), ('comer', 'to eat'), ('beber', 'to drink'), ('hablar', 'to speak'), ('mañana', 'tomorrow'),
      ('hoy', 'today'), ('ayer', 'yesterday')]
C[11] = es
els = [('H', 'Hydrogen'), ('He', 'Helium'), ('Li', 'Lithium'), ('Be', 'Beryllium'), ('B', 'Boron'), ('C', 'Carbon'),
       ('N', 'Nitrogen'), ('O', 'Oxygen'), ('F', 'Fluorine'), ('Ne', 'Neon'), ('Na', 'Sodium'), ('Mg', 'Magnesium'),
       ('Al', 'Aluminium'), ('Si', 'Silicon'), ('P', 'Phosphorus'), ('S', 'Sulfur'), ('Cl', 'Chlorine'), ('Ar', 'Argon'),
       ('K', 'Potassium'), ('Ca', 'Calcium'), ('Cu', 'Copper'), ('Zn', 'Zinc'), ('Ag', 'Silver'), ('Au', 'Gold'),
       ('Hg', 'Mercury'), ('Pb', 'Lead'), ('Sn', 'Tin'), ('U', 'Uranium'), ('Ni', 'Nickel')]
C[12] = [(f'Element with symbol {s}?', n) for s, n in els]
C[14] = [
    ('Time complexity of merge sort?', 'O(n log n)'), ('Time complexity of bubble sort?', 'O(n^2)'),
    ('Hash table lookup (average)?', 'O(1)'), ('Array access by index?', 'O(1)'),
    ('Linked list search?', 'O(n)'), ('Balanced BST insert?', 'O(log n)'),
    ('BFS complexity?', 'O(V + E)'), ('Dijkstra with a binary heap?', 'O((V + E) log V)'),
    ('Is quicksort stable?', 'No'), ('Is merge sort stable?', 'Yes'),
    ('What is memoization?', 'Caching results of function calls'),
    ('What does O(1) space mean?', 'Constant extra memory'),
    ('Fibonacci naive recursion complexity?', 'O(2^n)'),
    ('Heap sort complexity?', 'O(n log n)'),
]
C[15] = [
    ('Create and switch to a new branch?', '`git switch -c name`'), ('Show commit history compactly?', '`git log --oneline`'),
    ('Stage all changes?', '`git add -A`'), ('Discard changes in a file?', '`git restore file`'),
    ('Stash changes?', '`git stash`'), ('Apply the last stash?', '`git stash pop`'),
    ('Rename the current branch?', '`git branch -m new-name`'), ('Delete a local branch?', '`git branch -d name`'),
    ('Show remote URLs?', '`git remote -v`'), ('Fetch and rebase?', '`git pull --rebase`'),
    ('Amend the last commit?', '`git commit --amend`'), ('Cherry-pick a commit?', '`git cherry-pick <sha>`'),
    ('Show who changed each line?', '`git blame file`'), ('Find the commit that introduced a bug?', '`git bisect`'),
    ('Tag a release?', '`git tag v1.0.0`'), ('Show unstaged diff?', '`git diff`'),
    ('Show staged diff?', '`git diff --staged`'), ('Revert a commit with a new commit?', '`git revert <sha>`'),
    ('Clean untracked files?', '`git clean -fd`'),
]
C[16] = [
    ('What does INNER JOIN return?', 'Rows with matches in both tables'), ('What does LEFT JOIN return?', 'All left rows plus matches from the right'),
    ('What is a primary key?', 'A unique, non-null row identifier'), ('What is a foreign key?', 'A column referencing a primary key in another table'),
    ('What does GROUP BY do?', 'Groups rows for aggregate functions'), ('Remove duplicates in a result?', '`SELECT DISTINCT`'),
    ('What is an index?', 'A structure that speeds up lookups'), ('DELETE vs TRUNCATE?', 'TRUNCATE removes all rows quickly without row-level logging'),
    ('What does COALESCE do?', 'Returns the first non-null argument'), ('What is a transaction?', 'A unit of work that is atomic'),
    ('What does ACID stand for?', 'Atomicity, Consistency, Isolation, Durability'), ('Limit results to 10 rows?', '`LIMIT 10`'),
    ('What is normalization?', 'Organizing tables to reduce redundancy'), ('What is a view?', 'A stored named query'),
    ('UNION vs UNION ALL?', 'UNION removes duplicates, UNION ALL keeps them'), ('Pattern match a string?', '`LIKE \'abc%\'`'),
    ('Count rows?', '`SELECT COUNT(*) FROM t`'),
]
http = [(200, 'OK'), (201, 'Created'), (204, 'No Content'), (301, 'Moved Permanently'), (302, 'Found'),
        (304, 'Not Modified'), (400, 'Bad Request'), (401, 'Unauthorized'), (403, 'Forbidden'), (405, 'Method Not Allowed'),
        (409, 'Conflict'), (410, 'Gone'), (418, "I'm a teapot"), (422, 'Unprocessable Content'), (429, 'Too Many Requests'),
        (500, 'Internal Server Error'), (501, 'Not Implemented'), (502, 'Bad Gateway'), (503, 'Service Unavailable'),
        (504, 'Gateway Timeout'), (307, 'Temporary Redirect')]
C[17] = [(f'What does {c} mean?', m) for c, m in http]
C[18] = [('List files including hidden?', '`ls -la`'), ('Print working directory?', '`pwd`'), ('Create nested directories?', '`mkdir -p a/b/c`'),
         ('Remove a directory recursively?', '`rm -r dir`'), ('Copy a directory?', '`cp -r src dst`'), ('Move or rename a file?', '`mv a b`'),
         ('Search text in files?', '`grep -rn pattern .`'), ('Find files by name?', '`find . -name "*.js"`'), ('Show the end of a file and follow?', '`tail -f file`'),
         ('Count lines in a file?', '`wc -l file`'), ('Change file permissions?', '`chmod 644 file`'), ('Change file owner?', '`chown user:group file`'),
         ('Show running processes?', '`ps aux`'), ('Kill a process by PID?', '`kill <pid>`'), ('Show disk usage of a directory?', '`du -sh dir`'),
         ('Show free disk space?', '`df -h`'), ('Create a symlink?', '`ln -s target link`'), ('Archive a directory with tar+gzip?', '`tar -czf a.tar.gz dir`'),
         ('Extract a tar.gz?', '`tar -xzf a.tar.gz`'), ('Show command history?', '`history`'), ('Run as another user?', '`sudo -u user cmd`'),
         ('Show environment variables?', '`env`'), ('Redirect stderr to stdout?', '`2>&1`'), ('Show the manual for a command?', '`man cmd`'),
         ('Download a file?', '`curl -O url`'), ('Show open ports?', '`ss -tulpn`')]
C[19] = [('Area of a circle?', 'πr²'), ('Circumference of a circle?', '2πr'), ('Pythagorean theorem?', 'a² + b² = c²'),
         ('Quadratic formula?', 'x = (-b ± √(b² - 4ac)) / 2a'), ('Area of a triangle?', '½ · base · height'),
         ('Volume of a sphere?', '4/3 πr³'), ('Derivative of xⁿ?', 'n·xⁿ⁻¹'), ('Sum of 1..n?', 'n(n+1)/2'),
         ('(a + b)²?', 'a² + 2ab + b²'), ('log(ab)?', 'log a + log b'), ('sin²x + cos²x?', '1'), ('Slope of a line?', '(y₂ - y₁) / (x₂ - x₁)')]
C[20] = [('How many semitones in an octave?', '12'), ('What is a major third?', '4 semitones'), ('What is a perfect fifth?', '7 semitones'),
         ('Notes of C major chord?', 'C – E – G'), ('Relative minor of C major?', 'A minor'), ('What does "forte" mean?', 'Loud'),
         ('What does "piano" mean?', 'Soft'), ('How many beats in 4/4 time?', '4 quarter-note beats')]
C[21] = [('Build an image?', '`docker build -t name .`'), ('Run a container?', '`docker run name`'), ('List running containers?', '`docker ps`'),
         ('Stop a container?', '`docker stop <id>`'), ('What is a Dockerfile?', 'A script of instructions to build an image'),
         ('What is a volume?', 'Persistent storage managed by Docker'), ('Map a port?', '`-p 8080:80`'),
         ('What is docker compose?', 'A tool to define and run multi-container apps'), ('Open a shell in a container?', '`docker exec -it <id> sh`'),
         ('Remove unused data?', '`docker system prune`')]
C[22] = [('Closest planet to the Sun?', 'Mercury'), ('Largest planet?', 'Jupiter'), ('Planet with the most prominent rings?', 'Saturn'),
         ('Red planet?', 'Mars'), ('Hottest planet?', 'Venus'), ('Planet that rotates on its side?', 'Uranus'),
         ('Farthest planet from the Sun?', 'Neptune'), ('How many planets are in the Solar System?', '8'), ('Largest moon of Saturn?', 'Titan')]
C[24] = [('`\\d`?', 'A digit'), ('`\\w`?', 'A word character [A-Za-z0-9_]'), ('`\\s`?', 'Whitespace'), ('`^` and `$`?', 'Start and end of line'),
         ('`*`?', 'Zero or more'), ('`+`?', 'One or more'), ('`?` after a token?', 'Zero or one'), ('`{2,4}`?', 'Between 2 and 4 times'),
         ('`(?:...)`?', 'Non-capturing group'), ('`[^abc]`?', 'Any char except a, b, c'), ('`\\b`?', 'Word boundary'),
         ('`(?=...)`?', 'Positive lookahead'), ('Flag `i`?', 'Case-insensitive')]
C[25] = [('Define a function?', '`def f(x):`'), ('List comprehension of squares?', '`[x*x for x in xs]`'), ('Get the length of a list?', '`len(xs)`'),
         ('Mutable vs immutable: tuple?', 'Immutable'), ('Dictionary literal?', "`{'a': 1}`"), ('What is `None`?', 'The null value'),
         ('Floor division operator?', '`//`'), ('Exponent operator?', '`**`'), ('What does `range(5)` produce?', '0, 1, 2, 3, 4'),
         ('Open a file safely?', "`with open('f') as fh:`"), ('What is a virtual environment?', 'An isolated set of installed packages'),
         ('Install a package?', '`pip install name`'), ('What is `__init__`?', 'The constructor method of a class'),
         ('What is `self`?', 'The instance passed to methods'), ('Handle an exception?', '`try: ... except E: ...`'),
         ('What is a lambda?', 'An anonymous single-expression function'), ('Slice the last 3 items?', '`xs[-3:]`'),
         ('Reverse a list?', '`xs[::-1]`'), ('What is a set?', 'An unordered collection of unique items'),
         ('What does `enumerate` return?', 'Pairs of (index, item)'), ('What does `zip` do?', 'Pairs items from several iterables'),
         ('f-string example?', "`f'Hi {name}'`"), ('What is a decorator?', 'A function that wraps another function'),
         ('What does `pass` do?', 'Nothing — a placeholder statement')]
C[26] = [('Two-way binding directive?', '`v-model`'), ('Conditional rendering directive?', '`v-if`'), ('List rendering directive?', '`v-for`'),
         ('What does `ref()` create?', 'A reactive reference'), ('What is a computed property?', 'A cached value derived from reactive state')]
de = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn',
      'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn']
C[27] = [(w, str(i)) for i, w in enumerate(de)]
C[28] = [('Bonjour', 'Hello / Good day'), ('Bonsoir', 'Good evening'), ('Salut', 'Hi'), ('Au revoir', 'Goodbye'), ('Merci', 'Thank you'),
         ("S'il vous plaît", 'Please (formal)'), ('Comment ça va ?', "How are you?"), ('Ça va bien', "I'm fine"),
         ('Enchanté', 'Nice to meet you'), ('À bientôt', 'See you soon')]
C[29] = [(f'{a} × {b}', str(a * b)) for a in range(6, 10) for b in range(2, 10)][:30]
def roman(n):
    r = ''
    for v, s in [(1000, 'M'), (900, 'CM'), (500, 'D'), (400, 'CD'), (100, 'C'), (90, 'XC'), (50, 'L'), (40, 'XL'), (10, 'X'), (9, 'IX'), (5, 'V'), (4, 'IV'), (1, 'I')]:
        while n >= v: r += s; n -= v
    return r
C[30] = [(roman(n), str(n)) for n in [1, 4, 5, 9, 10, 14, 19, 27, 40, 44, 49, 50, 90, 99, 100, 400, 500, 900, 1000, 1666, 1984, 1999, 2024, 2026, 3999]]
C[31] = [('Fall of the Western Roman Empire?', '476'), ('Battle of Hastings?', '1066'), ('Magna Carta signed?', '1215'),
         ('Columbus reaches the Americas?', '1492'), ('Start of the Protestant Reformation?', '1517'), ('US Declaration of Independence?', '1776'),
         ('Storming of the Bastille?', '1789'), ('Battle of Waterloo?', '1815'), ('Start of World War I?', '1914'),
         ('End of World War II?', '1945'), ('First human on the Moon?', '1969'), ('Fall of the Berlin Wall?', '1989'),
         ('Gutenberg printing press (approx.)?', '1440'), ('Founding of the United Nations?', '1945'), ('World Wide Web proposed?', '1989')]
C[32] = [('Singleton?', 'Ensures a class has only one instance'), ('Factory method?', 'Delegates object creation to subclasses'),
         ('Observer?', 'Subscribers get notified of state changes'), ('Strategy?', 'Interchangeable algorithms behind one interface'),
         ('Decorator?', 'Adds behavior by wrapping an object'), ('Adapter?', 'Converts one interface into another'),
         ('Facade?', 'A simple interface to a complex subsystem'), ('Builder?', 'Constructs complex objects step by step'),
         ('Proxy?', 'A placeholder controlling access to another object'), ('Command?', 'Encapsulates a request as an object'),
         ('Iterator?', 'Sequential access without exposing internals'), ('Composite?', 'Treats individual objects and groups uniformly')]
C[33] = [('OSI layer 1?', 'Physical'), ('OSI layer 2?', 'Data link'), ('OSI layer 3?', 'Network'), ('OSI layer 4?', 'Transport'),
         ('OSI layer 7?', 'Application'), ('TCP vs UDP?', 'TCP is reliable and connection-oriented; UDP is not'),
         ('Default HTTPS port?', '443'), ('What does DNS do?', 'Resolves names to IP addresses'), ('What is a subnet mask?', 'Separates network and host parts of an IP')]
C[34] = [('Stack order?', 'LIFO'), ('Queue order?', 'FIFO'), ('What is a heap?', 'A tree where each parent is ≤ (or ≥) its children'),
         ('What is a trie?', 'A prefix tree for strings'), ('What is a graph?', 'Vertices connected by edges'),
         ('What is a hash collision?', 'Two keys mapping to the same bucket'), ('Doubly linked list?', 'Nodes link to both next and previous'),
         ('What is a BST?', 'Left subtree < node < right subtree'), ('What is a deque?', 'A double-ended queue'),
         ('Adjacency list vs matrix?', 'List is compact for sparse graphs; matrix gives O(1) edge lookup'),
         ('What is a set?', 'A collection of unique elements'), ('What is a priority queue?', 'Dequeues the highest-priority element first'),
         ('What is a ring buffer?', 'A fixed-size circular queue'), ('What is a bloom filter?', 'A probabilistic set with false positives')]
C[35] = [('Command palette?', 'Ctrl+Shift+P'), ('Quick open file?', 'Ctrl+P'), ('Toggle terminal?', 'Ctrl+`'), ('Toggle sidebar?', 'Ctrl+B'),
         ('Go to line?', 'Ctrl+G'), ('Multi-cursor next match?', 'Ctrl+D'), ('Comment line?', 'Ctrl+/'), ('Move line up/down?', 'Alt+↑ / Alt+↓'),
         ('Copy line down?', 'Shift+Alt+↓'), ('Rename symbol?', 'F2'), ('Go to definition?', 'F12'), ('Format document?', 'Shift+Alt+F'),
         ('Find in files?', 'Ctrl+Shift+F'), ('Split editor?', 'Ctrl+\\'), ('Delete line?', 'Ctrl+Shift+K'), ('Open settings?', 'Ctrl+,')]
C[36] = [('Find documents with age > 18?', '`db.users.find({ age: { $gt: 18 } })`'), ('Insert one document?', '`db.c.insertOne({...})`'),
         ('Update one field?', '`db.c.updateOne(q, { $set: { a: 1 } })`'), ('Delete many?', '`db.c.deleteMany(q)`'),
         ('Count documents?', '`db.c.countDocuments(q)`'), ('Sort descending by date?', '`.sort({ created: -1 })`'),
         ('Limit and skip?', '`.skip(20).limit(10)`'), ('Match any of values?', '`{ f: { $in: [a, b] } }`'),
         ('Regex search?', "`{ name: { $regex: 'abc', $options: 'i' } }`"), ('Project only some fields?', '`find(q, { name: 1, _id: 0 })`'),
         ('Increment a counter?', '`{ $inc: { n: 1 } }`'), ('Add to array?', '`{ $push: { tags: "x" } }`'),
         ('Add unique to array?', '`{ $addToSet: { tags: "x" } }`'), ('Group in aggregation?', '`{ $group: { _id: "$k", n: { $sum: 1 } } }`'),
         ('Join collections?', '`$lookup`'), ('Create an index?', '`db.c.createIndex({ f: 1 })`'),
         ('Field exists?', '`{ f: { $exists: true } }`'), ('Upsert?', '`updateOne(q, u, { upsert: true })`')]
C[37] = [('What is XSS?', 'Injecting malicious scripts into pages viewed by others'), ('What is CSRF?', 'Tricking a user\'s browser into making unwanted requests'),
         ('What is SQL injection?', 'Injecting SQL through unsanitized input'), ('How to store passwords?', 'Hash with a slow salted algorithm like bcrypt'),
         ('What does HttpOnly do on a cookie?', 'Hides it from JavaScript'), ('What is CORS?', 'Browser policy for cross-origin requests'),
         ('What is CSP?', 'Content Security Policy — restricts sources of scripts, styles, etc.')]
hira = [('あ', 'a'), ('い', 'i'), ('う', 'u'), ('え', 'e'), ('お', 'o'), ('か', 'ka'), ('き', 'ki'), ('く', 'ku'), ('け', 'ke'), ('こ', 'ko'),
        ('さ', 'sa'), ('し', 'shi'), ('す', 'su'), ('せ', 'se'), ('そ', 'so'), ('た', 'ta'), ('ち', 'chi'), ('つ', 'tsu'), ('て', 'te'), ('と', 'to'),
        ('な', 'na'), ('に', 'ni'), ('ぬ', 'nu'), ('ね', 'ne'), ('の', 'no'), ('は', 'ha'), ('ひ', 'hi'), ('ふ', 'fu'), ('へ', 'he'), ('ほ', 'ho')]
C[38] = hira
greek = 'Α α Alpha|Β β Beta|Γ γ Gamma|Δ δ Delta|Ε ε Epsilon|Ζ ζ Zeta|Η η Eta|Θ θ Theta|Ι ι Iota|Κ κ Kappa|Λ λ Lambda|Μ μ Mu|Ν ν Nu|Ξ ξ Xi|Ο ο Omicron|Π π Pi|Ρ ρ Rho|Σ σ Sigma|Τ τ Tau|Υ υ Upsilon|Φ φ Phi|Χ χ Chi|Ψ ψ Psi|Ω ω Omega'
C[39] = [(f'{g.split()[0]} {g.split()[1]}', g.split()[2]) for g in greek.split('|')]
states = [('Alabama', 'Montgomery'), ('Alaska', 'Juneau'), ('Arizona', 'Phoenix'), ('Arkansas', 'Little Rock'), ('California', 'Sacramento'),
          ('Colorado', 'Denver'), ('Connecticut', 'Hartford'), ('Delaware', 'Dover'), ('Florida', 'Tallahassee'), ('Georgia', 'Atlanta'),
          ('Hawaii', 'Honolulu'), ('Idaho', 'Boise'), ('Illinois', 'Springfield'), ('Indiana', 'Indianapolis'), ('Iowa', 'Des Moines'),
          ('Kansas', 'Topeka'), ('Kentucky', 'Frankfort'), ('Louisiana', 'Baton Rouge'), ('Maine', 'Augusta'), ('Maryland', 'Annapolis'),
          ('Massachusetts', 'Boston'), ('Michigan', 'Lansing'), ('Minnesota', 'Saint Paul'), ('Mississippi', 'Jackson'), ('Missouri', 'Jefferson City'),
          ('Montana', 'Helena'), ('Nebraska', 'Lincoln'), ('Nevada', 'Carson City'), ('New York', 'Albany'), ('Texas', 'Austin')]
C[40] = [(f'Capital of {s}?', c) for s, c in states]
C[41] = [('Speed of light in vacuum?', '299 792 458 m/s'), ('Gravitational constant G?', '6.674 × 10⁻¹¹ N·m²/kg²'),
         ('Planck constant h?', '6.626 × 10⁻³⁴ J·s'), ('Elementary charge e?', '1.602 × 10⁻¹⁹ C'), ('Avogadro constant?', '6.022 × 10²³ mol⁻¹'),
         ('Boltzmann constant?', '1.381 × 10⁻²³ J/K'), ('Standard gravity g?', '9.807 m/s²'), ('Electron mass?', '9.109 × 10⁻³¹ kg'),
         ('Absolute zero in °C?', '−273.15 °C'), ('Gas constant R?', '8.314 J/(mol·K)')]
C[42] = [('What is a Pod?', 'The smallest deployable unit, one or more containers'), ('What is a Deployment?', 'Manages replicated Pods declaratively'),
         ('What is a Service?', 'A stable network endpoint for a set of Pods'), ('List pods?', '`kubectl get pods`'),
         ('What is a Namespace?', 'A virtual cluster for isolating resources'), ('What is a ConfigMap?', 'Non-secret configuration as key-value pairs')]
morse = {'A': '.-', 'B': '-...', 'C': '-.-.', 'D': '-..', 'E': '.', 'F': '..-.', 'G': '--.', 'H': '....', 'I': '..', 'J': '.---', 'K': '-.-',
         'L': '.-..', 'M': '--', 'N': '-.', 'O': '---', 'P': '.--.', 'Q': '--.-', 'R': '.-.', 'S': '...', 'T': '-', 'U': '..-', 'V': '...-',
         'W': '.--', 'X': '-..-', 'Y': '-.--', 'Z': '--..'}
C[43] = [(f'Morse for {k}?', v) for k, v in morse.items()]
C[44] = [('Cow?', 'Moo'), ('Cat?', 'Meow'), ('Dog?', 'Woof'), ('Duck?', 'Quack')]
C[45] = [('Tell me about yourself', 'Keep it under 2 minutes: background → current role → why this job'),
         ('Biggest weakness?', 'Pick a real one and show how you are improving it')]
C[47] = [(f'{n} in binary?', bin(n)[2:]) for n in [5, 8, 10, 13, 16, 31, 42, 64, 100, 255]] + \
        [(f'{n} in hex?', hex(n)[2:].upper()) for n in [10, 15, 16, 26, 100, 127, 200, 255, 1024, 4096]]
C[48] = [('test', 'test')]

# ---------- build ----------
for n, owner, priv, name, seed, c in new_packs:
    uid = oid('64a', U[owner])
    packs.append({"_id": oid('64b', n), "user_id": uid, "user_name": uname[uid['$oid']], "private": priv,
                  "name": name, "path": "/def", "grade": 0, "shots": 0, "cardsCount": 0,
                  "deckCover": f"https://picsum.photos/seed/{seed}/300/200" if seed else "",
                  "type": "pack", "rating": 0, "created": dt(c), "updated": dt(c), "__v": 0})
P = {num(p['_id']): p for p in packs}

def day_after(md, add):
    m, d = map(int, md.split('-'))
    d += add
    while d > (31 if m == 10 else 30):
        d -= (31 if m == 10 else 30); m += 1
    return (m, d) if (m, d) <= (11, 23) else (11, 23)
fmt = lambda md: f"{md[0]:02d}-{md[1]:02d}"

graders = [u for u in U if u != 'eve']
cn, gn = max(num(c['_id']) for c in cards), max(num(g['_id']) for g in grades)
for pn in sorted(C):
    p = P[pn]
    pcreated = p['created']['$date'][5:10]
    owner_n = num(p['user_id'])
    graded_ratio = 0 if p['private'] or owner_n == 6 else rnd.choice([0.3, 0.5, 0.7, 0.9])
    for q, a in C[pn]:
        cn += 1
        created = day_after(pcreated, rnd.randint(0, 10))
        updated = day_after(fmt(created), rnd.randint(0, 6))
        g, s = 0, 0
        if rnd.random() < graded_ratio:
            g, s = rnd.choice([1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5]), rnd.randint(1, 6)
        com = rnd.choice(['tricky', 'review again', 'easy one', 'from the docs']) if rnd.random() < 0.08 else ''
        card = {"_id": oid('64c', cn), "cardsPack_id": p['_id'], "user_id": p['user_id'], "question": q, "answer": a,
                "grade": g, "shots": s, "type": "card", "rating": 0, "comments": com,
                "created": dt(fmt(created)), "updated": dt(fmt(updated)), "__v": 0}
        cards.append(card)
        if s:
            gn += 1
            grader = rnd.choice([x for x in graders if U[x] != owner_n])
            grades.append({"_id": oid('64d', gn), "card_id": card['_id'], "user_id": oid('64a', U[grader]),
                           "cardsPack_id": p['_id'], "grade": g, "shots": s,
                           "created": dt(fmt(updated)), "updated": dt(fmt(updated)), "__v": 0})

# recompute pack aggregates and users' public pack counts
for p in packs:
    pc = [c for c in cards if c['cardsPack_id'] == p['_id']]
    graded = [c for c in pc if c['shots']]
    p['cardsCount'] = len(pc)
    p['shots'] = sum(c['shots'] for c in graded)
    p['grade'] = round(sum(c['grade'] for c in graded) / len(graded), 2) if graded else 0
    if pc: p['updated'] = max([p['updated']] + [c['updated'] for c in pc], key=lambda d: d['$date'])
for u in users:
    u['publicCardPacksCount'] = sum(1 for p in packs if p['user_id'] == u['_id'] and not p['private'])

assert all(p['cardsCount'] <= 30 for p in packs) and len(packs) >= 40
S('users.json', users); S('packs.json', packs); S('cards.json', cards); S('grades.json', grades)
print(len(packs), 'packs,', len(cards), 'cards,', len(grades), 'grades')
for p in packs: print(p['_id']['$oid'][-2:], p['user_name'], p['name'], p['cardsCount'], p['grade'], p['shots'], 'private' if p['private'] else '')
print({u['name']: u['publicCardPacksCount'] for u in users})
