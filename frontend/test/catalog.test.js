import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterProducts, readFilters, categoryUrl } from '../src/utils/catalog.js';
const products = [
 {id:'1',name:'Portátil Básico',sku:'LAP-1',brand:'A',category:'Ordenadores',subcategory:'Portátiles',description:'16 GB DDR5',price:100,stock:2},
 {id:'2',name:'Portátil Pro',sku:'LAP-2',brand:'B',category:'Ordenadores',subcategory:'Portátiles',description:'32 GB DDR5',price:200,stock:0},
 {id:'3',name:'Ratón USB',sku:'MOU-1',brand:'A',category:'Periféricos',subcategory:'Ratones',description:'Óptico',price:10,stock:5},
];
const apply = query => filterProducts(products, readFilters(new URLSearchParams(query))).map(p=>p.id);
test('search ignores accents and case and combines words',()=>{assert.deepEqual(apply('q=PORTATIL+DDR5'),['1','2']);assert.deepEqual(apply('q=lap-2'),['2']);assert.deepEqual(apply('q=inexistente'),[]);});
test('combines categories, brands, inclusive price boundaries, stock and specs',()=>{assert.deepEqual(apply('category=Ordenadores&brand=A&min=100&max=100&stock=1&spec=DDR5'),['1']);assert.deepEqual(apply('category=Ordenadores&brand=B&stock=1'),[]);assert.deepEqual(apply('min=200&max=100'),[]);});
test('empty filters include all products and invalid numbers are ignored',()=>{assert.deepEqual(apply(''),['1','2','3']);assert.deepEqual(apply('min=abc'),['1','2','3']);});
test('sorting never mutates original catalogue',()=>{assert.deepEqual(apply('sort=precio-asc'),['3','1','2']);assert.deepEqual(apply('sort=precio-desc'),['2','1','3']);assert.deepEqual(products.map(p=>p.id),['1','2','3']);});
test('multiple brands are OR and selected specs are AND',()=>{assert.deepEqual(apply('brand=A&brand=B&spec=DDR5'),['1','2']);assert.deepEqual(apply('spec=DDR5&spec=32'),['2']);});
test('category URLs preserve accents and special characters',()=>{const u=new URL(categoryUrl('Ordenadores y Portátiles','SSD 2.5"'),'http://localhost');assert.equal(u.searchParams.get('category'),'Ordenadores y Portátiles');assert.equal(u.searchParams.get('subcategory'),'SSD 2.5"');});
