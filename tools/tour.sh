#!/usr/bin/env bash
# several walks in one turn of the queue
cd ~/IdeaProjects/enciende; W="python tools/walk.py"
$W shots/x --w 412 --h 915 --only open,two,guest1,guest2,guest3
$W shots/mad --slug madrid --only open,near
$W shots/nov --slug novetle --only open,lit,guest1
$W shots/usa --slug usansolo --only open,lit
$W shots/pc --w 1440 --h 900 --dpr 1 --only open,two,send,guest1,guest3
