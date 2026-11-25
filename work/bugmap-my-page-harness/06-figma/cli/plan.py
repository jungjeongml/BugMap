import json
from pathlib import Path
import xml.etree.ElementTree as ET

stage = Path(__file__).resolve().parents[1]
system = stage.parent / '05-design-system'
svg_ns = 'http://www.w3.org/2000/svg'
ET.register_namespace('', svg_ns)
def tag(node):
    return node.tag.split('}')[-1]

def layers(elements):
    content = []
    for element in elements:
        kind = tag(element)
        if kind in ['title', 'defs', 'clipPath']:
            continue
        props = dict(element.attrib)
        name = props.pop('id', '')
        if kind == 'g':
            content.extend(layers(element))
        elif kind == 'svg' or kind == 'path':
            if kind == 'svg':
                x, y = float(props.pop('x', 0)), float(props.pop('y', 0))
                element.attrib.pop('x', None)
                element.attrib.pop('y', None)
                content.append(dict(kind='svg', name=name, x=x, y=y, data=ET.tostring(element, encoding='unicode')))
            else:
                content.append(dict(kind='svg', name='무선 통신 표시', x=0, y=0, data=f'<svg xmlns="{svg_ns}" width="390" height="40" viewBox="0 0 390 40"><g fill="none" stroke="#BDCDC2" stroke-width="1.3">{ET.tostring(element, encoding="unicode")}</g></svg>'))
        elif kind in ['rect', 'image', 'text']:
            content.append(dict(kind=kind, name=name, props=props, text=element.text or ''))
        else:
            raise ValueError(kind)
    return content

screens = []
report = json.loads((system / 'render-report.json').read_text())
required = json.loads((stage.parent / '04-wireframes/wireframes.json').read_text())['screens']
for screen in required:
    identifier = screen['id'] + '--' + screen['state']
    svg = ET.parse(system / 'previews' / (identifier + '.svg')).getroot()
    contents = layers(svg)
    # The first color rectangle belongs to the overall frame.
    background = contents.pop(0)
    assert background['props']['width'] == '390' and background['props']['height'] == '844'
    screens.append(dict(screen=screen['id'], state=screen['state'], title=screen['title'],
                        background=background['props']['fill'], layers=contents))
print(json.dumps(screens, ensure_ascii=False, separators=(',', ':')))
