import json,sys,os
from PIL import Image,ImageFilter
from booth import run
S=512
A=[ (0,'jacaranda_tree',{}),(1,'island_tree_01',{'rot':.6}),(2,'tree_small_02',{}),(3,'fir_sapling_medium',{'pick':['medium_a']}),(4,'fir_sapling_medium',{'pick':['medium_b'],'rot':1}),(15,'fir_sapling_medium',{'pick':['medium_c'],'rot':2}),(5,'tree_small_02',{'rot':2.2}),(6,'island_tree_02',{'rot':1.1}),(7,'jacaranda_tree',{'rot':2.4}),(8,'searsia_lucida',{'pick':['lucida_c']}),(9,'searsia_lucida',{'pick':['lucida_a'],'rot':1}),(10,'island_tree_01',{'rot':3.6}),(11,'jacaranda_tree',{'bare':True}),(12,'island_tree_02',{'bare':True}),(13,'tree_small_02',{'bare':True}),(14,'searsia_lucida',{'pick':['lucida_b'],'bare':True})]
os.makedirs('cells',exist_ok=True); by={}
for c,n,o in A: by.setdefault(n,[]).append((c,o))
want=sys.argv[1:] or list(by)
for n in want:
    R=run([(n,{**o,'S':S}) for c,o in by[n]])
    for (c,o),(nn,cc) in zip(by[n],R): nn.save(f'cells/{c}_n.png'); cc.save(f'cells/{c}_c.png')
