#!/bin/bash

cat "a" | grep "b" | grep "c" |\
cat "a" | { grep "b|c" | grep "d|e"; } |
(cat "a" | grep "b|c" | grep "d|e") \
| cat "a" | grep "b" | grep "c" 
  
