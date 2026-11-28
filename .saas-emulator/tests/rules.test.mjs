import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import { readFile } from 'node:fs/promises';

const projectId = 'demo-barcontrol-saas';
let env;

before(async () => {
  const rules = await readFile(new URL('../firestore.rules', import.meta.url), 'utf8');
  env = await initializeTestEnvironment({
    projectId,
    firestore: { host: '127.0.0.1', port: 8080, rules },
  });
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, 'businesses/marbellebar'), { name: 'MarbelleBar', status: 'active' });
    await setDoc(doc(db, 'businesses/otrobar'), { name: 'Otro Bar', status: 'active' });
    await setDoc(doc(db, 'businesses/marbellebar/members/admin-1'), {
      role: 'owner', status: 'active', branchIds: ['principal'],
    });
    await setDoc(doc(db, 'businesses/marbellebar/members/manager-1'), {
      role: 'admin', status: 'active', branchIds: ['principal'],
    });
    await setDoc(doc(db, 'businesses/marbellebar/members/employee-1'), {
      role: 'employee', status: 'active', branchIds: ['principal'],
    });
    await setDoc(doc(db, 'businesses/otrobar/members/admin-2'), {
      role: 'owner', status: 'active', branchIds: ['principal'],
    });
    await setDoc(doc(db, 'businesses/marbellebar/branches/principal'), { name: 'Principal' });
    await setDoc(doc(db, 'businesses/otrobar/branches/principal'), { name: 'Principal' });
    await setDoc(doc(db, 'businesses/marbellebar/branches/principal/products/p1'), { name: 'Cerveza' });
    await setDoc(doc(db, 'businesses/otrobar/branches/principal/products/p1'), { name: 'Producto privado' });
    await setDoc(doc(db, 'businesses/marbellebar/branches/principal/tables/1'), {
      items: {}, orderLines: [], opened: false,
    });
  });
});

after(async () => { await env?.cleanup(); });

test('a member can read only the business where they belong', async () => {
  const db = env.authenticatedContext('admin-1').firestore();
  await assertSucceeds(getDoc(doc(db, 'businesses/marbellebar')));
  await assertFails(getDoc(doc(db, 'businesses/otrobar')));
});

test('a user from business A cannot read or query business B data', async () => {
  const db = env.authenticatedContext('admin-1').firestore();
  await assertFails(getDoc(doc(db, 'businesses/otrobar/branches/principal/products/p1')));
  await assertFails(getDocs(collection(db, 'businesses/otrobar/branches/principal/products')));
});

test('a user from business A cannot write into business B', async () => {
  const db = env.authenticatedContext('admin-1').firestore();
  await assertFails(setDoc(doc(db, 'businesses/otrobar/branches/principal/products/injected'), { name: 'Intruso' }));
  await assertFails(setDoc(doc(db, 'businesses/otrobar/branches/principal/sales/injected'), { total: 1 }));
  await assertFails(setDoc(doc(db, 'businesses/otrobar/members/injected'), {
    role: 'employee', status: 'active', branchIds: ['principal'],
  }));
});

test('an employee can read catalog and update an order table', async () => {
  const db = env.authenticatedContext('employee-1').firestore();
  await assertSucceeds(getDoc(doc(db, 'businesses/marbellebar/branches/principal/products/p1')));
  await assertSucceeds(updateDoc(doc(db, 'businesses/marbellebar/branches/principal/tables/1'), {
    items: { p1: 2 }, orderLines: [{ productId: 'p1', qty: 2 }], opened: true,
  }));
});

test('an employee cannot alter catalog, sales, expenses, or roles', async () => {
  const db = env.authenticatedContext('employee-1').firestore();
  await assertFails(setDoc(doc(db, 'businesses/marbellebar/branches/principal/products/new'), { name: 'Nuevo' }));
  await assertFails(setDoc(doc(db, 'businesses/marbellebar/branches/principal/sales/s1'), { total: 1000 }));
  await assertFails(setDoc(doc(db, 'businesses/marbellebar/branches/principal/expenses/e1'), { amount: 1000 }));
  await assertFails(setDoc(doc(db, 'businesses/marbellebar/members/employee-2'), {
    role: 'owner', status: 'active', branchIds: ['principal'],
  }));
});

test('a business owner can manage their business catalog, sales, expenses, and team', async () => {
  const db = env.authenticatedContext('admin-1').firestore();
  await assertSucceeds(setDoc(doc(db, 'businesses/marbellebar/branches/principal/products/p2'), { name: 'Agua' }));
  await assertSucceeds(setDoc(doc(db, 'businesses/marbellebar/branches/principal/sales/s1'), { total: 12000 }));
  await assertSucceeds(setDoc(doc(db, 'businesses/marbellebar/branches/principal/expenses/e1'), { amount: 2500 }));
  await assertSucceeds(setDoc(doc(db, 'businesses/marbellebar/members/employee-2'), {
    role: 'employee', status: 'active', branchIds: ['principal'],
  }));
  await assertFails(setDoc(doc(db, 'businesses/marbellebar/members/owner-2'), {
    role: 'owner', status: 'active', branchIds: ['*'],
  }));
});

test('a business administrator can manage tenant operations but cannot grant owner role', async () => {
  const db = env.authenticatedContext('manager-1').firestore();
  await assertSucceeds(setDoc(doc(db, 'businesses/marbellebar/branches/principal/products/p3'), { name: 'Jugo' }));
  await assertSucceeds(setDoc(doc(db, 'businesses/marbellebar/branches/principal/sales/s2'), { total: 8000 }));
  await assertSucceeds(setDoc(doc(db, 'businesses/marbellebar/members/employee-3'), {
    role: 'employee', status: 'active', branchIds: ['principal'],
  }));
  await assertFails(setDoc(doc(db, 'businesses/marbellebar/members/owner-3'), {
    role: 'owner', status: 'active', branchIds: ['*'],
  }));
});

test('an unauthenticated visitor cannot read tenant data', async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(db, 'businesses/marbellebar/branches/principal/products/p1')));
});

test('a member cannot write their own business selector index', async () => {
  const db = env.authenticatedContext('admin-1').firestore();
  await assertFails(setDoc(doc(db, 'users/admin-1/businesses/marbellebar'), { role: 'owner' }));
});
