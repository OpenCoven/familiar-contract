const assert = require('node:assert/strict');
const fs = require('node:fs');
const Ajv = require('ajv');
const schema = require('../../schemas/ordered-role.v1.schema.json');
const role = require('../../schemas/role.schema.json');
const ajv = new Ajv({strict: false}).addSchema(role);
const check = ajv.compile(schema);
const legacy = {name:'Local A', scope:'Project A', familiar:'Example'};
assert(ajv.validate(role, legacy));
assert(!check(legacy));
const pairs = schema.oneOf.flatMap(({properties:p}) =>
  p.order_role.enum.map(key => [p.order.const, key]));
assert.equal(pairs.length, 28);
assert.equal(new Set(pairs.map(([order]) => order)).size, 9);
for (const [order, order_role] of pairs) {
  const current = {...legacy, order, order_role};
  assert(check(current));
  for (const field of ['order', 'order_role', 'familiar', 'name', 'scope']) {
    const incomplete = {...current};
    delete incomplete[field];
    assert(!check(incomplete));
  }
  assert(!check({...current, order:'unknown'}));
  assert(!check({...current, order_role:'unknown'}));
  for (const [other, key] of pairs) {
    assert.equal(check({...current, order_role:key}), order === other);
  }
}
if (process.argv[2]) {
  const bytes = fs.readFileSync(process.argv[2]);
  assert.equal(require('node:crypto').createHash('sha256').update(bytes).digest('hex'),
    '532417e1c4c55cf2c9e802428381a324b04bf4e34282daf2d4eadea2d9846139');
  const registry = require('@iarna/toml').parse(bytes.toString());
  assert.equal(registry.schema, 'opencoven.familiar_orders.v1');
  assert.equal(registry.version, 1);
  assert.deepEqual(pairs, registry.order.flatMap(o => o.role.map(r => [o.key, r.key])));
}
console.log('Ordered roles v1: 28 pairs and compatibility checks passed');
