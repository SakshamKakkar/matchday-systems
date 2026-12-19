"""Local RESP2 integration test and warm, single-connection benchmark."""
from contextlib import contextmanager
from pathlib import Path
import socket
import subprocess
import tempfile
import time
import platform
import json

def port():
    with socket.socket() as s:
        s.bind(('127.0.0.1', 0))
        return s.getsockname()[1]

def frame(*args):
    return b'*%d\r\n'%len(args)+b''.join(b'$%d\r\n%s\r\n'%(len(x),x) for x in args)

@contextmanager
def server(p, file, master=0):
    proc=subprocess.Popen(['cache/pocketkv',str(p),'3',file,str(master)],stdout=subprocess.DEVNULL)
    try:
        for _ in range(80):
            try:
                s=socket.create_connection(('127.0.0.1',p),timeout=2)
                break
            except OSError:
                time.sleep(.025)
        else:
            raise RuntimeError('server failed to start')
        with s,s.makefile('rb') as f:
            def command(*tokens):
                s.sendall(frame(*tokens))
                line=f.readline()
                assert line
                if line.startswith(b'$') and int(line[1:])>=0:
                    return f.read(int(line[1:])+2)[:-2]
                return line.strip()
            yield command
    finally:
        proc.terminate()
        proc.wait(timeout=3)

with tempfile.TemporaryDirectory() as folder:
    file=str(Path(folder)/'main.snapshot')
    a=port()
    with server(a,file) as cmd:
        assert cmd(b'PING')==b'+PONG'
        for key in [b'a',b'b',b'c']:
            assert cmd(b'SET',key,b'v\r\n1')==b'+OK'
        assert cmd(b'GET',b'a')==b'v\r\n1'
        cmd(b'SET',b'd',b'4',b'EX',b'1')
        assert cmd(b'GET',b'b')==b'$-1'
        time.sleep(1.05)
        assert cmd(b'TTL',b'd')==b':-2'
        assert cmd(b'SAVE')==b'+OK'
    with server(a,file) as cmd:
        assert cmd(b'GET',b'a')==b'v\r\n1'
        with server(port(),file+'-replica',a) as replica:
            cmd(b'SET',b'goal',b'1')
            for _ in range(30):
                if replica(b'GET',b'goal')==b'1':break
                time.sleep(.1)
            else: raise AssertionError('replica lag')
            assert replica(b'SET',b'goal',b'2').startswith(b'-READONLY')
        for _ in range(100):cmd(b'GET',b'goal')
        times=[]
        start=time.perf_counter()
        for _ in range(5000):
            t=time.perf_counter_ns()
            assert cmd(b'GET',b'goal')==b'1'
            times.append((time.perf_counter_ns()-t)/1000)
        elapsed=time.perf_counter()-start
        times.sort()
        result=dict(platform=platform.platform(),workload='5000 sequential GETs of a one-byte value over one loopback TCP connection, 100 warmup',ops_sec=round(5000/elapsed),p50_us=times[2499],p95_us=times[4749],p99_us=times[4949],samples_us=times)
        print({k:v for k,v in result.items() if k!='samples_us'})
        Path('results/cache.json').write_text(json.dumps(result))

