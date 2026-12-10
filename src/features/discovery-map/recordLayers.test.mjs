import assert from 'node:assert/strict';
import test from 'node:test';
import styleSpec from 'mapbox-gl/dist/style-spec/index.cjs';
import { clusterIcon, recordCountLabel, recordCountOffset, recordCountSpacer, recordMarkerLabel, selectedClusterIcon } from './recordLayers.ts';

function labelSections(label, properties) {
  const { expression, latest } = styleSpec;
  const compiled = expression.createPropertyExpression(label, latest.layout_symbol['text-field']);
  assert.equal(compiled.result, 'success', JSON.stringify(compiled.value));
  const { sections } = compiled.value.evaluate({ zoom: 14 }, { type: 1, properties }, {}, undefined, [clusterIcon, selectedClusterIcon, recordCountSpacer]);
  return sections.filter(section => section.image || section.text);
}

test('lays out the icon and full abbreviated count as one cluster label', () => {
  for (const count of [2, 10, 998]) {
    const properties = { cluster_id: 42, point_count: count, point_count_abbreviated: count };
    const [icon, hiddenCount] = labelSections(recordMarkerLabel(), properties);
    const [selectedIcon] = labelSections(recordMarkerLabel(42), properties);
    const [spacer, visibleCount] = labelSections(recordCountLabel, properties);
    assert.equal(icon.image.toString(), clusterIcon);
    assert.equal(selectedIcon.image.toString(), selectedClusterIcon);
    assert.equal(hiddenCount.textColor.a, 0);
    assert.equal(spacer.image.toString(), recordCountSpacer);
    assert.equal(visibleCount.text, ` ${count}`);
    assert.equal(visibleCount.text, hiddenCount.text);
    assert.equal(visibleCount.fontStack, 'Open Sans Semibold,Arial Unicode MS Bold');
    assert.equal(hiddenCount.fontStack, visibleCount.fontStack);
  }
  assert.deepEqual(recordCountOffset, [0, -2]);
});

test('shows an icon without any count for individual records', () => {
  for (const kind of ['observed', 'collected']) {
    const sections = labelSections(recordMarkerLabel(), { recordId: 'record-42', kind });
    assert.equal(sections.length, 1);
    assert.equal(sections[0].image.toString(), clusterIcon);
    const [selected] = labelSections(recordMarkerLabel(undefined, 'record-42'), { recordId: 'record-42', kind });
    const [other] = labelSections(recordMarkerLabel(undefined, 'record-99'), { recordId: 'record-42', kind });
    assert.equal(selected.image.toString(), selectedClusterIcon);
    assert.equal(other.image.toString(), clusterIcon);
  }
});
