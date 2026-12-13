"""Normalize only exact Creative Commons license references, never infer a missing license."""
import re
from urllib.parse import urlparse
def canonical_license(label,url):
    m=re.fullmatch(r'CC BY(-SA)? (1\.0|2\.0|2\.5|3\.0|4\.0)',label or '')
    expected='/licenses/by'+('-sa' if m and m[1] else '')+'/'+m[2]+'/' if m else '/publicdomain/zero/1.0/' if label in ('CC0','CC0 1.0') else None
    if not expected or not isinstance(url,str): return None
    try:
        p=urlparse(url)
        if p.scheme not in ('http','https') or p.netloc not in ('creativecommons.org','www.creativecommons.org') or p.params or p.query or p.fragment: return None
        if p.path.rstrip('/')==expected.rstrip('/') or re.fullmatch(re.escape(expected)+r'(?:deed(?:\.[a-zA-Z-]+)?|legalcode(?:\.[a-zA-Z-]+)?)',p.path):
            return 'https://creativecommons.org'+expected
    except ValueError: pass
    return None
