import { Context, Env, Hono } from "hono";
import { env } from "hono/adapter";

import {todos} from "./data.json"
import { Ratelimit } from "@upstash/ratelimit";
import { BlankInput } from "hono/types";
import { Redis } from "@upstash/redis/cloudflare";  //by default it expects nodejs runtime thats why import from cloudflare
 
declare module "hono"{
    interface ContextVariableMap{
        ratelimit:Ratelimit
    }
}
const app=new Hono();

const cache=new Map()

class RedisRateLimiter{
    static instance: Ratelimit //upstash simple sdk over redis sdk--thin rapper\
    static getInstance(c: Context<Env,"/todos/:id",BlankInput >){
        if(!this.instance){ //optimisation thing
            const {REDIS_URL,REDIS_TOKEN}=  env<{
                REDIS_URL:string,
                REDIS_TOKEN:string
            }>(c)
        const redisClient=new Redis({
            token:REDIS_TOKEN,
            url:REDIS_URL,    //we can now acceess the actual redisdb
        })   
        const ratelimit=new Ratelimit({
            redis:redisClient,
            limiter:Ratelimit.slidingWindow(10,"10 s"),
            ephemeralCache:cache
        })
        this.instance=ratelimit
        return this.instance
        }else{
            return this.instance
        }
    }

}

app.use(async(c,next)=>{
    const ratelimit=RedisRateLimiter.getInstance(c)
    c.set("ratelimit",ratelimit)
    await next()
})

app.get('/todos/:id',async(c)=>{
    const ratelimit=c.get("ratelimit")
    const ip=c.req.raw.headers.get("CF-Connecting-IP")
    const {success}=await ratelimit.limit(ip??"anonymous");
    if(success){
    const todoId=c.req.param("id")
    const todoIndex=Number(todoId)
    const todo=todos[todoIndex]||{} //if todoindex gets 4 then it is undefined so we always return empty object
    return c.json(todo);
    }
    else{
        return c.json({message:'Too many requests'},{status:429})
    }
    
    
})

export default app