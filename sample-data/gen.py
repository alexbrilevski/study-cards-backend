import json, sys, os
os.chdir(sys.argv[1])
def L(f): return json.load(open(f))
def S(f, d):
    with open(f, 'w') as fh: json.dump(d, fh, indent=2, ensure_ascii=False); fh.write('\n')
oid = lambda p, n: {"$oid": f"{p}{n:021d}"}
dt = lambda s: {"$date": f"2026-{s}T10:00:00.000Z"}

users, packs, cards, grades = L('users.json'), L('packs.json'), L('cards.json'), L('grades.json')
uname = {u['_id']['$oid']: u['name'] for u in users}
U = {'admin': 1, 'alice': 2, 'bob': 3, 'charlie': 4, 'diana': 5}

# (pack no, owner, private, name, cover seed, created, updated)
new_packs = [
    (9,  'alice',   False, 'CSS Flexbox & Grid',       'css',      '09-03', '10-24'),
    (10, 'alice',   False, 'Node.js essentials',       'node',     '09-08', '10-24'),
    (11, 'bob',     False, 'Spanish basics',           'spanish',  '09-14', '10-25'),
    (12, 'bob',     False, 'Chemical elements',        'chem',     '09-16', '10-25'),
    (13, 'bob',     True,  'Bob shopping list',        '',         '09-18', '10-25'),
    (14, 'diana',   False, 'Algorithms & Big-O',       'algo',     '09-22', '10-26'),
    (15, 'diana',   False, 'Git commands',             'git',      '09-24', '10-26'),
    (16, 'diana',   False, 'SQL basics',               'sql',      '09-27', '10-26'),
    (17, 'admin',   False, 'HTTP status codes',        'http',     '09-29', '10-27'),
    (18, 'admin',   False, 'Linux shell',              '',         '10-02', '10-27'),
    (19, 'charlie', False, 'Math formulas',            'math',     '10-04', '10-27'),
    (20, 'charlie', False, 'Music theory',             '',         '10-06', '10-27'),
    (21, 'alice',   False, 'Docker basics',            'docker',   '10-08', '10-28'),
    (22, 'bob',     False, 'Solar system planets',     'planets',  '10-12', '10-28'),
    (23, 'diana',   True,  'Diana drafts',             '',         '10-14', '10-28'),
    (24, 'admin',   False, 'Regex cheatsheet',         'regex',    '10-15', '10-28'),
]
# (pack no, question, answer, grade, shots, comments)
new_cards = [
    (1,  'What is hoisting?', 'Moving declarations to the top of their scope before execution', 4, 2, ''),
    (1,  'What does `Array.prototype.map` return?', 'A new array with the callback results', 5, 1, ''),
    (1,  'What is the event loop?', 'The mechanism that processes the call stack and task queues', 2.5, 2, 'tricky'),
    (1,  'What is `NaN === NaN`?', 'false', 0, 0, ''),
    (1,  'Difference between `let` and `var`?', '`let` is block-scoped, `var` is function-scoped', 3, 1, ''),
    (1,  'What is a Promise?', 'An object representing the eventual result of an async operation', 0, 0, ''),
    (1,  'What does `this` refer to in an arrow function?', 'The `this` of the enclosing lexical scope', 4.5, 2, ''),
    (9,  'How to center an item with flexbox?', '`justify-content: center; align-items: center`', 5, 1, ''),
    (9,  'What does `fr` mean in CSS Grid?', 'A fraction of the free space in the grid container', 0, 0, ''),
    (10, 'What is `process.env`?', 'An object with the environment variables', 3.5, 2, ''),
    (10, 'What is the purpose of `package-lock.json`?', 'Locks exact dependency versions', 0, 0, ''),
    (11, 'hola', 'hello', 5, 3, ''),
    (11, 'gracias', 'thank you', 4, 1, ''),
    (12, 'Symbol of iron?', 'Fe', 2, 1, ''),
    (14, 'Time complexity of binary search?', 'O(log n)', 4, 2, ''),
    (14, 'Time complexity of quicksort (worst case)?', 'O(n^2)', 0, 0, ''),
    (15, 'How to undo the last commit but keep changes?', '`git reset --soft HEAD~1`', 3, 1, ''),
    (16, 'Difference between WHERE and HAVING?', 'WHERE filters rows, HAVING filters groups', 0, 0, ''),
    (17, 'What does 404 mean?', 'Not Found', 5, 2, ''),
    (21, 'Difference between image and container?', 'An image is a template, a container is a running instance', 0, 0, ''),
]

for n, owner, priv, name, seed, c, u in new_packs:
    uid = oid('64a', U[owner])
    packs.append({"_id": oid('64b', n), "user_id": uid, "user_name": uname[uid['$oid']], "private": priv,
                  "name": name, "path": "/def", "grade": 0, "shots": 0, "cardsCount": 0,
                  "deckCover": f"https://picsum.photos/seed/{seed}/300/200" if seed else "",
                  "type": "pack", "rating": 0, "created": dt(c), "updated": dt(u), "__v": 0})
P = {p['_id']['$oid']: p for p in packs}

graders = ['bob', 'diana', 'alice', 'admin']
cn, gn = len(cards), len(grades)
for i, (pn, q, a, g, s, com) in enumerate(new_cards):
    cn += 1
    p = P[oid('64b', pn)['$oid']]
    day = f"10-{min(28, 12 + i // 2):02d}"
    card = {"_id": oid('64c', cn), "cardsPack_id": p['_id'], "user_id": p['user_id'], "question": q, "answer": a,
            "grade": g, "shots": s, "type": "card", "rating": 0, "comments": com,
            "created": dt(day), "updated": dt('10-28'), "__v": 0}
    cards.append(card)
    if s:
        gn += 1
        grader = next(x for x in graders[i % 4:] + graders if oid('64a', U[x]) != p['user_id'])
        grades.append({"_id": oid('64d', gn), "card_id": card['_id'], "user_id": oid('64a', U[grader]),
                       "cardsPack_id": p['_id'], "grade": g, "shots": s,
                       "created": dt('10-27'), "updated": dt('10-28'), "__v": 0})

# recompute pack aggregates and users' public pack counts
for p in packs:
    pc = [c for c in cards if c['cardsPack_id'] == p['_id']]
    graded = [c for c in pc if c['shots']]
    p['cardsCount'] = len(pc)
    p['shots'] = sum(c['shots'] for c in graded)
    p['grade'] = round(sum(c['grade'] for c in graded) / len(graded), 2) if graded else 0
for u in users:
    u['publicCardPacksCount'] = sum(1 for p in packs if p['user_id'] == u['_id'] and not p['private'])

S('users.json', users); S('packs.json', packs); S('cards.json', cards); S('grades.json', grades)
print(len(packs), 'packs,', len(cards), 'cards,', len(grades), 'grades')
for p in packs: print(p['_id']['$oid'][-2:], p['user_name'], p['name'], p['cardsCount'], p['grade'], p['shots'], 'private' if p['private'] else '')
print({u['name']: u['publicCardPacksCount'] for u in users})
