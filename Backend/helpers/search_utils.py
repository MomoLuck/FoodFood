import re

# --- query so umbauen, dass ö<->oe, ä<->ae, ü<->ue, ß<->ss matchen
def buildSearchRegex(q):
    out = []
    i = 0
    while i < len(q):
        c = q[i]
        # --- digraph zuerst (oe vor o!)
        digraph = q[i:i+2].lower()
        if digraph in ('oe', 'ae', 'ue', 'ss'):
            mapping = {'oe': '(?:oe|ö)', 'ae': '(?:ae|ä)', 'ue': '(?:ue|ü)', 'ss': '(?:ss|ß)'}
            out.append(mapping[digraph])
            i += 2
            continue
        # --- echtes umlaut-zeichen
        if c.lower() in 'öäüß':
            mapping = {'ö': '(?:oe|ö)', 'ä': '(?:ae|ä)', 'ü': '(?:ue|ü)', 'ß': '(?:ss|ß)'}
            out.append(mapping[c.lower()])
            i += 1
            continue
        # --- normale chars regex-escapen
        out.append(re.escape(c))
        i += 1
    return ''.join(out)
