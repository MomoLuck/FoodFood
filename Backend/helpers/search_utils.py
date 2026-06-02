import re

// --- kein ö,ä,ü,ß
def buildSearchRegex(q):
    out = []
    i = 0
    while i < len(q):
        c = q[i]
        digraph = q[i:i+2].lower()
        if digraph in ('oe', 'ae', 'ue', 'ss'):
            mapping = {'oe': '(?:oe|ö)', 'ae': '(?:ae|ä)', 'ue': '(?:ue|ü)', 'ss': '(?:ss|ß)'}
            out.append(mapping[digraph])
            i += 2
            continue
        if c.lower() in 'öäüß':
            mapping = {'ö': '(?:oe|ö)', 'ä': '(?:ae|ä)', 'ü': '(?:ue|ü)', 'ß': '(?:ss|ß)'}
            out.append(mapping[c.lower()])
            i += 1
            continue
        out.append(re.escape(c))
        i += 1
    return ''.join(out)
